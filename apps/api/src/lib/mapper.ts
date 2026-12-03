import { asc, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import type {
  BatchDTO,
  BatchQualityDTO,
  BatchStageDTO,
  BatchStatus,
  FarmerProfile,
  ProcessMethod,
  QualitySource,
  StageStatus,
  StageType,
} from "@jejakpanen/shared";
import { batchQuality, batches, stages, users } from "../db/schema";

export function resolvePhotoUrl(
  photoKey: string | null,
  apiOrigin: string
): string | null {
  if (!photoKey) return null;
  if (photoKey.startsWith("http://") || photoKey.startsWith("https://")) {
    return photoKey;
  }
  return `${apiOrigin}/api/photos/${encodeURIComponent(photoKey)}`;
}

export function mapFarmerProfile(
  row: typeof users.$inferSelect
): FarmerProfile {
  return {
    id: row.id,
    phone: row.phone,
    name: row.name,
    farmName: row.farmName,
    village: row.village,
    regency: row.regency,
    altitudeMdpl: row.altitudeMdpl,
    areaHa: row.areaHa,
    farmLat: row.farmLat,
    farmLng: row.farmLng,
    createdAt: row.createdAt,
  };
}

export async function loadBatchByCode(
  d1: D1Database,
  code: string,
  apiOrigin: string
): Promise<BatchDTO | null> {
  const db = drizzle(d1);
  const [batch] = await db
    .select()
    .from(batches)
    .where(eq(batches.code, code))
    .limit(1);
  if (!batch) return null;

  const [farmer] = await db
    .select()
    .from(users)
    .where(eq(users.id, batch.farmerId))
    .limit(1);
  if (!farmer) return null;

  const stageRows = await db
    .select()
    .from(stages)
    .where(eq(stages.batchId, batch.id))
    .orderBy(asc(stages.stepOrder), asc(stages.createdAt));

  const [qualityRow] = await db
    .select()
    .from(batchQuality)
    .where(eq(batchQuality.batchId, batch.id))
    .limit(1);

  return assembleBatchDTO(batch, farmer, stageRows, qualityRow ?? null, apiOrigin);
}

export async function loadBatchesForFarmer(
  d1: D1Database,
  farmerId: string,
  apiOrigin: string
): Promise<BatchDTO[]> {
  const db = drizzle(d1);
  const [farmer] = await db
    .select()
    .from(users)
    .where(eq(users.id, farmerId))
    .limit(1);
  if (!farmer) return [];

  const batchRows = await db
    .select()
    .from(batches)
    .where(eq(batches.farmerId, farmerId))
    .orderBy(desc(batches.updatedAt));

  const out: BatchDTO[] = [];
  for (const batch of batchRows) {
    const stageRows = await db
      .select()
      .from(stages)
      .where(eq(stages.batchId, batch.id))
      .orderBy(asc(stages.stepOrder), asc(stages.createdAt));
    const [qualityRow] = await db
      .select()
      .from(batchQuality)
      .where(eq(batchQuality.batchId, batch.id))
      .limit(1);
    out.push(
      assembleBatchDTO(batch, farmer, stageRows, qualityRow ?? null, apiOrigin)
    );
  }
  return out;
}

function assembleBatchDTO(
  batch: typeof batches.$inferSelect,
  farmer: typeof users.$inferSelect,
  stageRows: Array<typeof stages.$inferSelect>,
  qualityRow: typeof batchQuality.$inferSelect | null,
  apiOrigin: string
): BatchDTO {
  const mappedStages: BatchStageDTO[] = stageRows.map((s) => ({
    id: s.id,
    batchId: s.batchId,
    stepOrder: s.stepOrder,
    stageType: s.stageType as StageType,
    title: s.title,
    status: s.status as StageStatus,
    startedAt: s.startedAt,
    completedAt: s.completedAt,
    notes: s.notes,
    photoKey: s.photoKey,
    photoUrl: resolvePhotoUrl(s.photoKey, apiOrigin),
    photoLat: s.photoLat,
    photoLng: s.photoLng,
    photoTakenAt: s.photoTakenAt,
  }));

  const mappedQuality: BatchQualityDTO | null = qualityRow
    ? {
        moisturePct: qualityRow.moisturePct,
        dryingDays: qualityRow.dryingDays,
        defectPct: qualityRow.defectPct,
        source: qualityRow.source as QualitySource,
        measuredAt: qualityRow.measuredAt,
      }
    : null;

  return {
    id: batch.id,
    code: batch.code,
    farmerId: batch.farmerId,
    variety: batch.variety,
    processMethod: batch.processMethod as ProcessMethod,
    status: batch.status as BatchStatus,
    statusReason: batch.statusReason,
    harvestDate: batch.harvestDate,
    packedDate: batch.packedDate,
    cherryWeightKg: batch.cherryWeightKg,
    greenWeightKg: batch.greenWeightKg,
    pricePerKg: batch.pricePerKg,
    isDemo: batch.isDemo === 1,
    createdAt: batch.createdAt,
    updatedAt: batch.updatedAt,
    stages: mappedStages,
    quality: mappedQuality,
    farmer: {
      name: farmer.name,
      farmName: farmer.farmName,
      village: farmer.village,
      regency: farmer.regency,
      altitudeMdpl: farmer.altitudeMdpl,
      areaHa: farmer.areaHa,
      farmLat: farmer.farmLat,
      farmLng: farmer.farmLng,
    },
  };
}
