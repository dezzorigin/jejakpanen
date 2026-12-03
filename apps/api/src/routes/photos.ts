import { Hono } from "hono";
import type { AppEnv } from "../env";
import { requireAuth } from "../lib/auth";

export const photoRoutes = new Hono<AppEnv>();

const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB cap (client compresses < 250 KB)

photoRoutes.post("/", requireAuth, async (c) => {
  const contentType = c.req.header("Content-Type") || "";
  let bytes: ArrayBuffer;
  let mime = "image/jpeg";

  if (contentType.includes("multipart/form-data")) {
    const form = await c.req.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") {
      return c.json({ error: "File foto tidak ditemukan." }, 400);
    }
    mime = file.type || "image/jpeg";
    bytes = await file.arrayBuffer();
  } else {
    mime = contentType.split(";")[0] || "image/jpeg";
    bytes = await c.req.arrayBuffer();
  }

  if (!mime.startsWith("image/")) {
    return c.json({ error: "Hanya file gambar yang diperbolehkan." }, 400);
  }
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_PHOTO_BYTES) {
    return c.json(
      { error: "Ukuran foto harus antara 1 byte hingga 2 MB." },
      400
    );
  }

  const ext = mime === "image/webp" ? "webp" : mime === "image/png" ? "png" : "jpg";
  const key = `${c.get("userId")}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  await c.env.PHOTOS.put(key, bytes, {
    httpMetadata: {
      contentType: mime,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });

  const origin = new URL(c.req.url).origin;
  return c.json(
    {
      photoKey: key,
      photoUrl: `${origin}/api/photos/${encodeURIComponent(key)}`,
      sizeBytes: bytes.byteLength,
    },
    201
  );
});

photoRoutes.get("/:key", async (c) => {
  const key = decodeURIComponent(c.req.param("key"));
  const obj = await c.env.PHOTOS.get(key);
  if (!obj) {
    return c.json({ error: "Foto tidak ditemukan." }, 404);
  }

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  headers.set("ETag", obj.httpEtag);

  return new Response(obj.body, { headers });
});
