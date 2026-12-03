import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { deriveBatchStatus } from "@jejakpanen/shared";
import { hashPassword } from "../lib/auth";
import { batchQuality, batches, stages, users } from "./schema";

export const DEMO_FARMER_ID = "farmer-riski-bener-meriah";
export const DEMO_FARMER_PHONE = "081234567890";
export const DEMO_FARMER_PASSWORD = "kopi";

const DEMO_PHOTOS = {
  petik:
    "https://images.unsplash.com/photo-1511537190424-bbbab87ac5eb?auto=format&fit=crop&w=900&q=80",
  jemur:
    "https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=900&q=80",
  kemas:
    "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=900&q=80",
  kebun:
    "https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=900&q=80",
};

let seeded = false;

export async function ensureSeedData(d1: D1Database): Promise<void> {
  if (seeded) return;
  const db = drizzle(d1);

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, DEMO_FARMER_ID))
    .limit(1);

  if (existing.length > 0) {
    seeded = true;
    return;
  }

  const now = "2026-11-24T08:00:00.000Z";
  const passwordHash = await hashPassword(DEMO_FARMER_PASSWORD);

  await db
    .insert(users)
    .values({
      id: DEMO_FARMER_ID,
      phone: DEMO_FARMER_PHONE,
      passwordHash,
      name: "Riski",
      farmName: "Kebun Gayo Keluarga Riski",
      village: "Timang Gajah",
      regency: "Bener Meriah, Aceh",
      altitudeMdpl: 1400,
      areaHa: 2.5,
      farmLat: 4.7161,
      farmLng: 96.8067,
      createdAt: now,
    })
    .onConflictDoNothing();

  const demoBatches = [
    {
      id: "batch-demo-004",
      code: "JP-BM-20261119-004",
      variety: "100% Arabika Gayo",
      processMethod: "honey" as const,
      harvestDate: "2026-11-19",
      packedDate: "2026-11-21",
      cherryWeightKg: 145,
      greenWeightKg: 26,
      pricePerKg: 135000,
      quality: { moisturePct: 11.2, dryingDays: 3, defectPct: 2.0 },
      stages: [
        {
          id: "st-004-1",
          stepOrder: 1,
          stageType: "petik" as const,
          title: "Petik",
          status: "selesai" as const,
          startedAt: "2026-11-19T07:15:00+07:00",
          completedAt: "2026-11-19T14:30:00+07:00",
          notes: "Petik selektif buah merah penuh bersama kelompok kebun.",
          photoKey: DEMO_PHOTOS.petik,
          photoLat: 4.7161,
          photoLng: 96.8067,
          photoTakenAt: "2026-11-19T09:10:00+07:00",
        },
        {
          id: "st-004-2",
          stepOrder: 2,
          stageType: "olah_jemur" as const,
          title: "Olah & Jemur",
          status: "selesai" as const,
          startedAt: "2026-11-19T16:00:00+07:00",
          completedAt: "2026-11-21T15:00:00+07:00",
          notes: "Proses honey, dijemur 3 hari di para-para dengan cuaca cerah.",
          photoKey: DEMO_PHOTOS.jemur,
          photoLat: 4.7161,
          photoLng: 96.8067,
          photoTakenAt: "2026-11-21T13:20:00+07:00",
        },
        {
          id: "st-004-3",
          stepOrder: 3,
          stageType: "kemas" as const,
          title: "Kualitas & Kemas",
          status: "selesai" as const,
          startedAt: "2026-11-21T16:00:00+07:00",
          completedAt: "2026-11-21T17:10:00+07:00",
          notes: "Green bean dikemas karung grainpro + label QR unik.",
          photoKey: DEMO_PHOTOS.kemas,
          photoLat: 4.7161,
          photoLng: 96.8067,
          photoTakenAt: "2026-11-21T17:05:00+07:00",
        },
      ],
    },
    {
      id: "batch-demo-002",
      code: "JP-BM-20261115-002",
      variety: "100% Arabika Gayo",
      processMethod: "honey" as const,
      harvestDate: "2026-11-15",
      packedDate: null,
      cherryWeightKg: 110,
      greenWeightKg: null,
      pricePerKg: null,
      quality: { moisturePct: 18.0, dryingDays: 6, defectPct: 12.0 },
      stages: [
        {
          id: "st-002-1",
          stepOrder: 1,
          stageType: "petik" as const,
          title: "Petik",
          status: "selesai" as const,
          startedAt: "2026-11-15T07:30:00+07:00",
          completedAt: "2026-11-15T14:00:00+07:00",
          notes: "Petik buah merah di blok barat kebun.",
          photoKey: DEMO_PHOTOS.petik,
          photoLat: 4.7152,
          photoLng: 96.8051,
          photoTakenAt: "2026-11-15T09:00:00+07:00",
        },
        {
          id: "st-002-2",
          stepOrder: 2,
          stageType: "olah_jemur" as const,
          title: "Olah & Jemur",
          status: "gagal" as const,
          startedAt: "2026-11-15T16:00:00+07:00",
          completedAt: "2026-11-20T15:00:00+07:00",
          notes:
            "Hujan berkepanjangan 15-20 Nov, biji tidak kering (kadar air 18%) dan mulai berjamur. Batch ditolak.",
          photoKey: DEMO_PHOTOS.jemur,
          photoLat: 4.7152,
          photoLng: 96.8051,
          photoTakenAt: "2026-11-20T14:40:00+07:00",
        },
        {
          id: "st-002-3",
          stepOrder: 3,
          stageType: "kemas" as const,
          title: "Kualitas & Kemas",
          status: "belum" as const,
          startedAt: null,
          completedAt: null,
          notes: "Tidak dilanjutkan karena tahap penjemuran gagal.",
          photoKey: null,
          photoLat: null,
          photoLng: null,
          photoTakenAt: null,
        },
      ],
    },
    {
      id: "batch-demo-006",
      code: "JP-BM-20261122-006",
      variety: "Arabika Abyssinia",
      processMethod: "honey" as const,
      harvestDate: "2026-11-22",
      packedDate: null,
      cherryWeightKg: 95,
      greenWeightKg: null,
      pricePerKg: null,
      quality: { moisturePct: 15.0, dryingDays: 2, defectPct: null },
      stages: [
        {
          id: "st-006-1",
          stepOrder: 1,
          stageType: "petik" as const,
          title: "Petik",
          status: "selesai" as const,
          startedAt: "2026-11-22T07:00:00+07:00",
          completedAt: "2026-11-22T13:45:00+07:00",
          notes: "Buah merah merata, sortasi rambang di kebun.",
          photoKey: DEMO_PHOTOS.petik,
          photoLat: 4.7178,
          photoLng: 96.8089,
          photoTakenAt: "2026-11-22T09:20:00+07:00",
        },
        {
          id: "st-006-2",
          stepOrder: 2,
          stageType: "olah_jemur" as const,
          title: "Olah & Jemur",
          status: "berjalan" as const,
          startedAt: "2026-11-23T08:00:00+07:00",
          completedAt: null,
          notes: "Sedang dijemur di rumah pengering sejak 23 Nov, dibolak-balik tiap 3 jam.",
          photoKey: DEMO_PHOTOS.jemur,
          photoLat: 4.7178,
          photoLng: 96.8089,
          photoTakenAt: "2026-11-23T11:15:00+07:00",
        },
        {
          id: "st-006-3",
          stepOrder: 3,
          stageType: "kemas" as const,
          title: "Kualitas & Kemas",
          status: "belum" as const,
          startedAt: null,
          completedAt: null,
          notes: null,
          photoKey: null,
          photoLat: null,
          photoLng: null,
          photoTakenAt: null,
        },
      ],
    },
    {
      id: "batch-demo-001",
      code: "JP-BM-20261110-001",
      variety: "100% Arabika Gayo",
      processMethod: "full_wash" as const,
      harvestDate: "2026-11-10",
      packedDate: "2026-11-16",
      cherryWeightKg: 130,
      greenWeightKg: 21,
      pricePerKg: 95000,
      quality: { moisturePct: 14.0, dryingDays: 5, defectPct: 8.0 },
      stages: [
        {
          id: "st-001-1",
          stepOrder: 1,
          stageType: "petik" as const,
          title: "Petik",
          status: "selesai" as const,
          startedAt: "2026-11-10T07:00:00+07:00",
          completedAt: "2026-11-10T15:00:00+07:00",
          notes: "Panen perdana bulan November.",
          photoKey: DEMO_PHOTOS.petik,
          photoLat: 4.7148,
          photoLng: 96.8075,
          photoTakenAt: "2026-11-10T10:00:00+07:00",
        },
        {
          id: "st-001-2",
          stepOrder: 2,
          stageType: "olah_jemur" as const,
          title: "Olah & Jemur",
          status: "selesai" as const,
          startedAt: "2026-11-10T17:00:00+07:00",
          completedAt: "2026-11-15T16:00:00+07:00",
          notes: "Cuaca mendung 5 hari sehingga pengeringan kurang merata.",
          photoKey: DEMO_PHOTOS.jemur,
          photoLat: 4.7148,
          photoLng: 96.8075,
          photoTakenAt: "2026-11-14T13:00:00+07:00",
        },
        {
          id: "st-001-3",
          stepOrder: 3,
          stageType: "kemas" as const,
          title: "Kualitas & Kemas",
          status: "selesai" as const,
          startedAt: "2026-11-16T09:00:00+07:00",
          completedAt: "2026-11-16T11:30:00+07:00",
          notes: "Dikemas dengan catatan transparan kadar air 14% dan harga disesuaikan.",
          photoKey: DEMO_PHOTOS.kemas,
          photoLat: 4.7148,
          photoLng: 96.8075,
          photoTakenAt: "2026-11-16T11:00:00+07:00",
        },
      ],
    },
    {
      id: "batch-demo-007",
      code: "JP-BM-20261124-007",
      variety: "Arabika Timtim",
      processMethod: "natural" as const,
      harvestDate: "2026-11-24",
      packedDate: null,
      cherryWeightKg: 80,
      greenWeightKg: null,
      pricePerKg: null,
      quality: { moisturePct: null, dryingDays: null, defectPct: null },
      stages: [
        {
          id: "st-007-1",
          stepOrder: 1,
          stageType: "petik" as const,
          title: "Petik",
          status: "berjalan" as const,
          startedAt: "2026-11-24T07:30:00+07:00",
          completedAt: null,
          notes: "Baru mulai petik pagi hari di lereng utara.",
          photoKey: DEMO_PHOTOS.kebun,
          photoLat: 4.7169,
          photoLng: 96.8044,
          photoTakenAt: "2026-11-24T07:45:00+07:00",
        },
        {
          id: "st-007-2",
          stepOrder: 2,
          stageType: "olah_jemur" as const,
          title: "Olah & Jemur",
          status: "belum" as const,
          startedAt: null,
          completedAt: null,
          notes: null,
          photoKey: null,
          photoLat: null,
          photoLng: null,
          photoTakenAt: null,
        },
        {
          id: "st-007-3",
          stepOrder: 3,
          stageType: "kemas" as const,
          title: "Kualitas & Kemas",
          status: "belum" as const,
          startedAt: null,
          completedAt: null,
          notes: null,
          photoKey: null,
          photoLat: null,
          photoLng: null,
          photoTakenAt: null,
        },
      ],
    },
  ];

  for (const item of demoBatches) {
    const derived = deriveBatchStatus(item.stages, item.quality);
    await db
      .insert(batches)
      .values({
        id: item.id,
        code: item.code,
        farmerId: DEMO_FARMER_ID,
        variety: item.variety,
        processMethod: item.processMethod,
        status: derived.status,
        statusReason: derived.reason,
        harvestDate: item.harvestDate,
        packedDate: item.packedDate,
        cherryWeightKg: item.cherryWeightKg,
        greenWeightKg: item.greenWeightKg,
        pricePerKg: item.pricePerKg,
        isDemo: 1,
        createdAt: `${item.harvestDate}T07:00:00.000Z`,
        updatedAt: `${item.packedDate ?? item.harvestDate}T17:00:00.000Z`,
      })
      .onConflictDoNothing();

    for (const st of item.stages) {
      await db
        .insert(stages)
        .values({
          ...st,
          batchId: item.id,
          createdAt: `${item.harvestDate}T07:00:00.000Z`,
        })
        .onConflictDoNothing();
    }

    await db
      .insert(batchQuality)
      .values({
        batchId: item.id,
        moisturePct: item.quality.moisturePct,
        dryingDays: item.quality.dryingDays,
        defectPct: item.quality.defectPct,
        source: "petani",
        measuredAt: item.packedDate ? `${item.packedDate}T16:30:00+07:00` : null,
      })
      .onConflictDoNothing();
  }

  seeded = true;
}
