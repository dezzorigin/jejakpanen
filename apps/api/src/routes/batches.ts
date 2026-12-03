import { and, asc, eq, like } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { Hono } from "hono";
import {
  createBatchSchema,
  createCustomStageSchema,
  DEFAULT_STAGES,
  deriveBatchStatus,
  generateBatchCode,
  updateStageSchema,
  type StageStatus,
  type StageType,
} from "@jejakpanen/shared";
import { batchQuality, batches, stages } from "../db/schema";
import { ensureSeedData } from "../db/seed";
import type { AppEnv } from "../env";
import { requireAuth } from "../lib/auth";
import { loadBatchByCode, loadBatchesForFarmer } from "../lib/mapper";

export const batchRoutes = new Hono<AppEnv>();

batchRoutes.use("*", requireAuth);

function getApiOrigin(reqUrl: string): string {
  const url = new URL(reqUrl);
  return `${url.protocol}//${url.host}`;
}

batchRoutes.get("/", async (c) => {
  await ensureSeedData(c.env.DB);
  const items = await loadBatchesForFarmer(
    c.env.DB,
    c.get("userId"),
    getApiOrigin(c.req.url)
  );
  return c.json({ batches: items });
});

batchRoutes.post("/", async (c) => {
  await ensureSeedData(c.env.DB);
  const body = await c.req.json().catch(() => null);
  const parsed = createBatchSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? "Data batch tidak valid." },
      400
    );
  }

  const db = drizzle(c.env.DB);
  const farmerId = c.get("userId");
  const data = parsed.data;
  const now = new Date().toISOString();

  // Idempotent offline sync: if client sent a specific code that already exists for this farmer, return it
  let requestedCode = data.code;
  if (requestedCode) {
    const existing = await loadBatchByCode(
      c.env.DB,
      requestedCode,
      getApiOrigin(c.req.url)
    );
    if (existing && existing.farmerId === farmerId) {
      return c.json({ batch: existing }, 200);
    }
    // If another farmer already owns this code, ignore client's code and allocate a fresh unique one
    if (existing && existing.farmerId !== farmerId) {
      requestedCode = undefined;
    }
  }

  const datePrefix = `JP-BM-${data.harvestDate.replace(/-/g, "")}-`;
  const sameDay = await db
    .select({ code: batches.code })
    .from(batches)
    .where(like(batches.code, `${datePrefix}%`));

  const usedCodes = new Set(sameDay.map((r) => r.code));
  let code = requestedCode;
  if (!code || usedCodes.has(code)) {
    let seq = sameDay.length + 1;
    do {
      code = generateBatchCode(data.harvestDate, seq);
      seq++;
    } while (usedCodes.has(code));
  }
  const batchId = crypto.randomUUID();
  const derived = deriveBatchStatus(DEFAULT_STAGES);

  await db.insert(batches).values({
    id: batchId,
    code,
    farmerId,
    variety: data.variety,
    processMethod: data.processMethod,
    status: derived.status,
    statusReason: derived.reason,
    harvestDate: data.harvestDate,
    packedDate: null,
    cherryWeightKg: data.cherryWeightKg,
    greenWeightKg: null,
    pricePerKg: null,
    isDemo: 0,
    createdAt: now,
    updatedAt: now,
  });

  for (const def of DEFAULT_STAGES) {
    await db.insert(stages).values({
      id: crypto.randomUUID(),
      batchId,
      stepOrder: def.stepOrder,
      stageType: def.stageType,
      title: def.title,
      status: def.status,
      startedAt: def.stepOrder === 1 ? now : null,
      completedAt: null,
      notes: def.stepOrder === 1 && data.notes ? data.notes : null,
      photoKey: null,
      photoLat: null,
      photoLng: null,
      photoTakenAt: null,
      createdAt: now,
    });
  }

  await db.insert(batchQuality).values({
    batchId,
    moisturePct: null,
    dryingDays: null,
    defectPct: null,
    source: "petani",
    measuredAt: null,
  });

  const created = await loadBatchByCode(c.env.DB, code, getApiOrigin(c.req.url));
  return c.json({ batch: created }, 201);
});

batchRoutes.get("/:code", async (c) => {
  await ensureSeedData(c.env.DB);
  const code = c.req.param("code");
  const batch = await loadBatchByCode(c.env.DB, code, getApiOrigin(c.req.url));
  if (!batch || batch.farmerId !== c.get("userId")) {
    return c.json({ error: "Batch tidak ditemukan." }, 404);
  }
  return c.json({ batch });
});

batchRoutes.post("/:code/stages", async (c) => {
  const code = c.req.param("code");
  const body = await c.req.json().catch(() => null);
  const parsed = createCustomStageSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? "Data tahap tidak valid." },
      400
    );
  }

  const db = drizzle(c.env.DB);
  const [batch] = await db
    .select()
    .from(batches)
    .where(and(eq(batches.code, code), eq(batches.farmerId, c.get("userId"))))
    .limit(1);

  if (!batch) {
    return c.json({ error: "Batch tidak ditemukan." }, 404);
  }

  const existingStages = await db
    .select()
    .from(stages)
    .where(eq(stages.batchId, batch.id))
    .orderBy(asc(stages.stepOrder));

  const nextOrder =
    existingStages.reduce((max, s) => Math.max(max, s.stepOrder), 0) + 1;
  const now = new Date().toISOString();

  await db.insert(stages).values({
    id: crypto.randomUUID(),
    batchId: batch.id,
    stepOrder: nextOrder,
    stageType: "custom",
    title: parsed.data.title,
    status: "berjalan",
    startedAt: now,
    completedAt: null,
    notes: parsed.data.notes || null,
    photoKey: null,
    photoLat: null,
    photoLng: null,
    photoTakenAt: null,
    createdAt: now,
  });

  const updated = await loadBatchByCode(c.env.DB, code, getApiOrigin(c.req.url));
  return c.json({ batch: updated }, 201);
});

batchRoutes.patch("/:code/stages/:stageId", async (c) => {
  const code = c.req.param("code");
  const stageId = c.req.param("stageId");
  const body = await c.req.json().catch(() => null);
  const parsed = updateStageSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: parsed.error.issues[0]?.message ?? "Data tahap tidak valid." },
      400
    );
  }

  const db = drizzle(c.env.DB);
  const [batch] = await db
    .select()
    .from(batches)
    .where(and(eq(batches.code, code), eq(batches.farmerId, c.get("userId"))))
    .limit(1);

  if (!batch) {
    return c.json({ error: "Batch tidak ditemukan." }, 404);
  }

  const [targetStage] = await db
    .select()
    .from(stages)
    .where(and(eq(stages.id, stageId), eq(stages.batchId, batch.id)))
    .limit(1);

  if (!targetStage) {
    return c.json({ error: "Tahap tidak ditemukan." }, 404);
  }

  const data = parsed.data;
  const now = new Date().toISOString();

  if (data.status === "gagal" && !data.notes?.trim()) {
    return c.json(
      { error: "Wajib menyertakan alasan saat menandai tahap gagal." },
      400
    );
  }

  await db
    .update(stages)
    .set({
      status: data.status,
      notes: data.notes !== undefined ? data.notes : targetStage.notes,
      photoKey: data.photoKey !== undefined ? data.photoKey : targetStage.photoKey,
      photoLat: data.photoLat !== undefined ? data.photoLat : targetStage.photoLat,
      photoLng: data.photoLng !== undefined ? data.photoLng : targetStage.photoLng,
      photoTakenAt:
        data.photoTakenAt !== undefined
          ? data.photoTakenAt
          : data.photoKey
            ? now
            : targetStage.photoTakenAt,
      startedAt: targetStage.startedAt ?? data.startedAt ?? now,
      completedAt:
        data.status === "selesai" || data.status === "gagal"
          ? data.completedAt ?? now
          : null,
    })
    .where(eq(stages.id, stageId));

  // Auto-activate the next "belum" stage when this stage is marked selesai
  const allStages = await db
    .select()
    .from(stages)
    .where(eq(stages.batchId, batch.id))
    .orderBy(asc(stages.stepOrder));

  if (data.status === "selesai") {
    const nextStage = allStages.find(
      (s) => s.stepOrder > targetStage.stepOrder && s.status === "belum"
    );
    if (nextStage) {
      await db
        .update(stages)
        .set({ status: "berjalan", startedAt: now })
        .where(eq(stages.id, nextStage.id));
      nextStage.status = "berjalan";
    }
  }

  // Update quality metrics if provided
  const [existingQuality] = await db
    .select()
    .from(batchQuality)
    .where(eq(batchQuality.batchId, batch.id))
    .limit(1);

  const nextMoisture =
    data.moisturePct !== undefined
      ? data.moisturePct
      : existingQuality?.moisturePct ?? null;
  const nextDrying =
    data.dryingDays !== undefined
      ? data.dryingDays
      : existingQuality?.dryingDays ?? null;
  const nextDefect =
    data.defectPct !== undefined
      ? data.defectPct
      : existingQuality?.defectPct ?? null;

  if (
    data.moisturePct !== undefined ||
    data.dryingDays !== undefined ||
    data.defectPct !== undefined
  ) {
    if (existingQuality) {
      await db
        .update(batchQuality)
        .set({
          moisturePct: nextMoisture,
          dryingDays: nextDrying,
          defectPct: nextDefect,
          measuredAt: now,
        })
        .where(eq(batchQuality.batchId, batch.id));
    } else {
      await db.insert(batchQuality).values({
        batchId: batch.id,
        moisturePct: nextMoisture,
        dryingDays: nextDrying,
        defectPct: nextDefect,
        source: "petani",
        measuredAt: now,
      });
    }
  }

  // Re-derive deterministic batch status from updated stages & quality
  const freshStages = await db
    .select()
    .from(stages)
    .where(eq(stages.batchId, batch.id))
    .orderBy(asc(stages.stepOrder));

  const derived = deriveBatchStatus(
    freshStages.map((s) => ({
      stageType: s.stageType as StageType,
      status: s.status as StageStatus,
      notes: s.notes,
    })),
    { moisturePct: nextMoisture, defectPct: nextDefect }
  );

  const packedDate =
    targetStage.stageType === "kemas" && data.status === "selesai"
      ? now.slice(0, 10)
      : batch.packedDate;

  await db
    .update(batches)
    .set({
      status: derived.status,
      statusReason: derived.reason,
      packedDate,
      greenWeightKg:
        data.greenWeightKg !== undefined ? data.greenWeightKg : batch.greenWeightKg,
      pricePerKg:
        data.pricePerKg !== undefined ? data.pricePerKg : batch.pricePerKg,
      updatedAt: now,
    })
    .where(eq(batches.id, batch.id));

  const updated = await loadBatchByCode(c.env.DB, code, getApiOrigin(c.req.url));
  return c.json({ batch: updated });
});
