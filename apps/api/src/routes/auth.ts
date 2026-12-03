import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import {
  loginFarmerSchema,
  registerFarmerSchema,
  updateFarmerProfileSchema,
} from "@jejakpanen/shared";
import { DEMO_FARMER_ID, ensureSeedData } from "../db/seed";
import { users } from "../db/schema";
import type { AppEnv } from "../env";
import {
  hashPassword,
  requireAuth,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "../lib/auth";
import { mapFarmerProfile } from "../lib/mapper";

export const authRoutes = new Hono<AppEnv>();

function attachSessionCookie(c: Parameters<typeof setCookie>[0], token: string) {
  const isHttps = c.req.url.startsWith("https://");
  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: isHttps ? "None" : "Lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

authRoutes.post("/register", async (c) => {
  await ensureSeedData(c.env.DB);
  const body = await c.req.json().catch(() => null);
  const parsed = registerFarmerSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid." },
      400
    );
  }

  const db = drizzle(c.env.DB);
  const data = parsed.data;
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.phone, data.phone))
    .limit(1);

  if (existing.length > 0) {
    return c.json(
      { error: "Nomor HP sudah terdaftar. Silakan masuk dengan akun tersebut." },
      409
    );
  }

  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(data.password);
  const now = new Date().toISOString();

  await db.insert(users).values({
    id,
    phone: data.phone,
    passwordHash,
    name: data.name,
    farmName: data.farmName,
    village: data.village,
    regency: data.regency,
    altitudeMdpl: data.altitudeMdpl,
    areaHa: data.areaHa,
    farmLat: data.farmLat,
    farmLng: data.farmLng,
    createdAt: now,
  });

  const [created] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  const token = await signSessionToken(
    id,
    c.env.SESSION_SECRET || "dev-jejakpanen-secret"
  );
  attachSessionCookie(c, token);

  return c.json({ token, farmer: mapFarmerProfile(created) }, 201);
});

authRoutes.post("/login", async (c) => {
  await ensureSeedData(c.env.DB);
  const body = await c.req.json().catch(() => null);
  const parsed = loginFarmerSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? "Data login tidak valid." },
      400
    );
  }

  const db = drizzle(c.env.DB);
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.phone, parsed.data.phone))
    .limit(1);

  if (!user) {
    return c.json({ error: "Nomor HP atau kata sandi salah." }, 401);
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    return c.json({ error: "Nomor HP atau kata sandi salah." }, 401);
  }

  const token = await signSessionToken(
    user.id,
    c.env.SESSION_SECRET || "dev-jejakpanen-secret"
  );
  attachSessionCookie(c, token);

  return c.json({ token, farmer: mapFarmerProfile(user) });
});

authRoutes.post("/demo-login", async (c) => {
  await ensureSeedData(c.env.DB);
  const db = drizzle(c.env.DB);
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, DEMO_FARMER_ID))
    .limit(1);

  if (!user) {
    return c.json({ error: "Akun demo belum tersedia." }, 500);
  }

  const token = await signSessionToken(
    user.id,
    c.env.SESSION_SECRET || "dev-jejakpanen-secret"
  );
  attachSessionCookie(c, token);

  return c.json({ token, farmer: mapFarmerProfile(user) });
});

authRoutes.post("/logout", (c) => {
  deleteCookie(c, SESSION_COOKIE_NAME, { path: "/" });
  return c.json({ ok: true });
});

authRoutes.get("/me", requireAuth, async (c) => {
  await ensureSeedData(c.env.DB);
  const db = drizzle(c.env.DB);
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, c.get("userId")))
    .limit(1);

  if (!user) {
    return c.json({ error: "Akun tidak ditemukan." }, 404);
  }
  return c.json({ farmer: mapFarmerProfile(user) });
});

authRoutes.patch("/me", requireAuth, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = updateFarmerProfileSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? "Data profil tidak valid." },
      400
    );
  }

  const db = drizzle(c.env.DB);
  const userId = c.get("userId");
  await db.update(users).set(parsed.data).where(eq(users.id, userId));

  const [updated] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return c.json({ farmer: mapFarmerProfile(updated) });
});
