import { Hono } from "hono";
import { ensureSeedData } from "../db/seed";
import type { AppEnv } from "../env";
import { loadBatchByCode } from "../lib/mapper";

export const publicRoutes = new Hono<AppEnv>();

publicRoutes.get("/batches/:code", async (c) => {
  await ensureSeedData(c.env.DB);
  const code = c.req.param("code").trim();
  const origin = new URL(c.req.url).origin;
  const batch = await loadBatchByCode(c.env.DB, code, origin);

  if (!batch) {
    return c.json(
      {
        error: "Batch tidak terdaftar di server JejakPanen.",
        code,
      },
      404
    );
  }

  return c.json({
    verifiedByServer: true,
    verifiedAt: new Date().toISOString(),
    batch,
  });
});
