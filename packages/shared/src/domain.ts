import { z } from "zod";

export const PROCESS_METHODS = [
  "full_wash",
  "semi_wash",
  "honey",
  "natural",
] as const;
export type ProcessMethod = (typeof PROCESS_METHODS)[number];

export const PROCESS_METHOD_LABELS: Record<ProcessMethod, string> = {
  full_wash: "Full Wash",
  semi_wash: "Semi Wash (Giling Basah)",
  honey: "Honey",
  natural: "Natural",
};

export const VARIETY_PRESETS = [
  "100% Arabika Gayo",
  "Arabika Abyssinia",
  "Arabika Timtim",
  "Arabika Bourbon",
] as const;

export const BATCH_STATUSES = [
  "berjalan",
  "selesai",
  "kualitas_rendah",
  "gagal",
] as const;
export type BatchStatus = (typeof BATCH_STATUSES)[number];

export const STAGE_TYPES = [
  "petik",
  "olah_jemur",
  "kemas",
  "custom",
] as const;
export type StageType = (typeof STAGE_TYPES)[number];

export const STAGE_STATUSES = [
  "belum",
  "berjalan",
  "selesai",
  "gagal",
] as const;
export type StageStatus = (typeof STAGE_STATUSES)[number];

export const QUALITY_SOURCES = ["petani", "lab"] as const;
export type QualitySource = (typeof QUALITY_SOURCES)[number];

export const QUALITY_THRESHOLDS = {
  maxMoisturePct: 12.5,
  maxDefectPct: 5,
} as const;

export const DEFAULT_STAGES: ReadonlyArray<{
  stepOrder: number;
  stageType: StageType;
  title: string;
  status: StageStatus;
}> = [
  { stepOrder: 1, stageType: "petik", title: "Petik", status: "berjalan" },
  { stepOrder: 2, stageType: "olah_jemur", title: "Olah & Jemur", status: "belum" },
  { stepOrder: 3, stageType: "kemas", title: "Kualitas & Kemas", status: "belum" },
];

export interface StageStateInput {
  stageType: StageType;
  status: StageStatus;
  notes?: string | null;
}

export interface QualityStateInput {
  moisturePct?: number | null;
  defectPct?: number | null;
}

export interface DerivedBatchState {
  status: BatchStatus;
  reason: string;
}

/**
 * Deterministic state machine for coffee batch status.
 * Status is never chosen manually from a dropdown; it is derived strictly from
 * stage outcomes and measured farm quality parameters.
 */
export function deriveBatchStatus(
  stages: ReadonlyArray<StageStateInput>,
  quality?: QualityStateInput | null
): DerivedBatchState {
  const failedStage = stages.find((s) => s.status === "gagal");
  if (failedStage) {
    return {
      status: "gagal",
      reason:
        failedStage.notes?.trim() ||
        "Salah satu tahapan gagal dan batch ditutup.",
    };
  }

  const coreTypes: ReadonlyArray<StageType> = ["petik", "olah_jemur", "kemas"];
  const allCoreDone = coreTypes.every((type) =>
    stages.some((s) => s.stageType === type && s.status === "selesai")
  );

  if (allCoreDone) {
    const reasons: string[] = [];
    if (
      quality?.moisturePct != null &&
      quality.moisturePct > QUALITY_THRESHOLDS.maxMoisturePct
    ) {
      reasons.push(
        `kadar air ${quality.moisturePct}% melebihi batas ${QUALITY_THRESHOLDS.maxMoisturePct}%`
      );
    }
    if (
      quality?.defectPct != null &&
      quality.defectPct > QUALITY_THRESHOLDS.maxDefectPct
    ) {
      reasons.push(
        `tingkat cacat ${quality.defectPct}% melebihi batas ${QUALITY_THRESHOLDS.maxDefectPct}%`
      );
    }

    if (reasons.length > 0) {
      return {
        status: "kualitas_rendah",
        reason: `Selesai dengan kualitas di bawah standar (${reasons.join(", ")}).`,
      };
    }

    return {
      status: "selesai",
      reason: "Semua tahapan selesai dan memenuhi standar kualitas kebun.",
    };
  }

  const activeStage = stages.find((s) => s.status === "berjalan");
  if (activeStage) {
    const label =
      activeStage.stageType === "petik"
        ? "Petik"
        : activeStage.stageType === "olah_jemur"
          ? "Olah & Jemur"
          : activeStage.stageType === "kemas"
            ? "Kualitas & Kemas"
            : "Tahap tambahan";
    return {
      status: "berjalan",
      reason: `Sedang pada tahap ${label}.`,
    };
  }

  return {
    status: "berjalan",
    reason: "Batch sedang berlangsung di kebun.",
  };
}

export function generateBatchCode(dateIso: string, sequence: number): string {
  const compact = dateIso.replace(/-/g, "").slice(0, 8);
  const seq = String(Math.max(1, sequence)).padStart(3, "0");
  return `JP-BM-${compact}-${seq}`;
}

export const registerFarmerSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  phone: z
    .string()
    .trim()
    .min(6, "Nomor HP / akun minimal 6 karakter")
    .max(32),
  password: z.string().min(4, "Kata sandi minimal 4 karakter").max(128),
  farmName: z.string().trim().min(2).max(100).default("Kebun Kopi Keluarga"),
  village: z.string().trim().min(2).max(100).default("Timang Gajah"),
  regency: z.string().trim().min(2).max(100).default("Bener Meriah, Aceh"),
  altitudeMdpl: z.coerce.number().int().min(100).max(3000).default(1400),
  areaHa: z.coerce.number().min(0.1).max(500).default(2.0),
  farmLat: z.coerce.number().min(-90).max(90).default(4.7161),
  farmLng: z.coerce.number().min(-180).max(180).default(96.8067),
});

export const loginFarmerSchema = z.object({
  phone: z.string().trim().min(3, "Masukkan nomor HP"),
  password: z.string().min(1, "Masukkan kata sandi"),
});

export const updateFarmerProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  farmName: z.string().trim().min(2).max(100).optional(),
  village: z.string().trim().min(2).max(100).optional(),
  regency: z.string().trim().min(2).max(100).optional(),
  altitudeMdpl: z.coerce.number().int().min(100).max(3000).optional(),
  areaHa: z.coerce.number().min(0.1).max(500).optional(),
  farmLat: z.coerce.number().min(-90).max(90).optional(),
  farmLng: z.coerce.number().min(-180).max(180).optional(),
});

export const createBatchSchema = z.object({
  code: z.string().trim().min(5).max(40).optional(),
  variety: z.string().trim().min(2, "Varietas wajib diisi").max(80),
  processMethod: z.enum(PROCESS_METHODS),
  harvestDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal YYYY-MM-DD"),
  cherryWeightKg: z.coerce.number().min(0.5, "Estimasi bobot minimal 0.5 kg").max(100000),
  notes: z.string().trim().max(400).optional().default(""),
});

export const updateStageSchema = z.object({
  status: z.enum(STAGE_STATUSES),
  notes: z.string().trim().max(500).optional().nullable(),
  photoKey: z.string().trim().max(255).optional().nullable(),
  photoLat: z.coerce.number().min(-90).max(90).optional().nullable(),
  photoLng: z.coerce.number().min(-180).max(180).optional().nullable(),
  photoTakenAt: z.string().optional().nullable(),
  startedAt: z.string().optional().nullable(),
  completedAt: z.string().optional().nullable(),
  // Optional fields supplied when completing packaging / quality stage
  greenWeightKg: z.coerce.number().min(0.1).max(100000).optional().nullable(),
  pricePerKg: z.coerce.number().min(0).max(10000000).optional().nullable(),
  moisturePct: z.coerce.number().min(0).max(100).optional().nullable(),
  dryingDays: z.coerce.number().int().min(0).max(90).optional().nullable(),
  defectPct: z.coerce.number().min(0).max(100).optional().nullable(),
});

export const createCustomStageSchema = z.object({
  title: z.string().trim().min(2, "Nama tahap minimal 2 karakter").max(60),
  notes: z.string().trim().max(400).optional().default(""),
});

export interface FarmerProfile {
  id: string;
  phone: string;
  name: string;
  farmName: string;
  village: string;
  regency: string;
  altitudeMdpl: number;
  areaHa: number;
  farmLat: number;
  farmLng: number;
  createdAt: string;
}

export interface BatchStageDTO {
  id: string;
  batchId: string;
  stepOrder: number;
  stageType: StageType;
  title: string;
  status: StageStatus;
  startedAt: string | null;
  completedAt: string | null;
  notes: string | null;
  photoKey: string | null;
  photoUrl: string | null;
  photoLat: number | null;
  photoLng: number | null;
  photoTakenAt: string | null;
}

export interface BatchQualityDTO {
  moisturePct: number | null;
  dryingDays: number | null;
  defectPct: number | null;
  source: QualitySource;
  measuredAt: string | null;
}

export interface BatchDTO {
  id: string;
  code: string;
  farmerId: string;
  variety: string;
  processMethod: ProcessMethod;
  status: BatchStatus;
  statusReason: string;
  harvestDate: string;
  packedDate: string | null;
  cherryWeightKg: number;
  greenWeightKg: number | null;
  pricePerKg: number | null;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
  stages: BatchStageDTO[];
  quality: BatchQualityDTO | null;
  farmer: {
    name: string;
    farmName: string;
    village: string;
    regency: string;
    altitudeMdpl: number;
    areaHa: number;
    farmLat: number;
    farmLng: number;
  };
}
