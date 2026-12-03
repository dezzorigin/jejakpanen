import { Hono } from "hono";
import { cors } from "hono/cors";
import { ensureSeedData } from "./db/seed";
import type { AppEnv } from "./env";
import { authRoutes } from "./routes/auth";
import { batchRoutes } from "./routes/batches";
import { photoRoutes } from "./routes/photos";
import { publicRoutes } from "./routes/public";

const app = new Hono<AppEnv>();

app.use(
  "/api/*",
  cors({
    origin: (origin, c) => {
      if (!origin) return "";
      const configured = String(c.env.ALLOWED_ORIGINS || "")
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);
      if (
        origin.startsWith("http://localhost:") ||
        origin.startsWith("http://127.0.0.1:") ||
        configured.includes(origin)
      ) {
        return origin;
      }
      return configured[0] || origin;
    },
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    credentials: true,
    maxAge: 86400,
  })
);

app.get("/api/health", async (c) => {
  await ensureSeedData(c.env.DB);
  return c.json({
    ok: true,
    service: "jejakpanen-api",
    storage: "cloudflare-d1+r2",
    timestamp: new Date().toISOString(),
  });
});

app.route("/api/auth", authRoutes);
app.route("/api/batches", batchRoutes);
app.route("/api/photos", photoRoutes);
app.route("/api/public", publicRoutes);

export default app;
