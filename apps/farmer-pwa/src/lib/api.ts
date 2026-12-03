import {
  DEFAULT_STAGES,
  deriveBatchStatus,
  type BatchDTO,
  type FarmerProfile,
  type ProcessMethod,
} from "@jejakpanen/shared";
import {
  cacheBatches,
  cacheSingleBatch,
  enqueueOfflineOp,
  getCachedBatches,
  getPendingOps,
  removePendingOp,
} from "./offline-db";

export const API_BASE =
  (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "";

export const BUYER_VERIFY_ORIGIN =
  (import.meta.env.VITE_BUYER_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://localhost:5174";

const TOKEN_KEY = "jp_auth_token_v2";
const FARMER_KEY = "jp_farmer_profile_v2";

export function getSavedToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getSavedFarmer(): FarmerProfile | null {
  try {
    const raw = localStorage.getItem(FARMER_KEY);
    return raw ? (JSON.parse(raw) as FarmerProfile) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, farmer: FarmerProfile): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(FARMER_KEY, JSON.stringify(farmer));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(FARMER_KEY);
}

export function buildBuyerQrUrl(code: string): string {
  return `${BUYER_VERIFY_ORIGIN}/b/${encodeURIComponent(code)}`;
}

async function apiFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const token = getSavedToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !(init.body instanceof Blob) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      (data as { error?: string }).error || `Gagal (${res.status})`
    );
  }
  return data as T;
}

export async function registerFarmer(input: {
  name: string;
  phone: string;
  password: string;
  farmName?: string;
  village?: string;
  regency?: string;
  altitudeMdpl?: number;
  areaHa?: number;
  farmLat?: number;
  farmLng?: number;
}): Promise<{ token: string; farmer: FarmerProfile }> {
  const res = await apiFetch<{ token: string; farmer: FarmerProfile }>(
    "/api/auth/register",
    { method: "POST", body: JSON.stringify(input) }
  );
  saveSession(res.token, res.farmer);
  return res;
}

export async function loginFarmer(input: {
  phone: string;
  password: string;
}): Promise<{ token: string; farmer: FarmerProfile }> {
  const res = await apiFetch<{ token: string; farmer: FarmerProfile }>(
    "/api/auth/login",
    { method: "POST", body: JSON.stringify(input) }
  );
  saveSession(res.token, res.farmer);
  return res;
}

export async function loginDemoFarmer(): Promise<{
  token: string;
  farmer: FarmerProfile;
}> {
  const res = await apiFetch<{ token: string; farmer: FarmerProfile }>(
    "/api/auth/demo-login",
    { method: "POST" }
  );
  saveSession(res.token, res.farmer);
  return res;
}

export async function fetchMe(): Promise<FarmerProfile> {
  const res = await apiFetch<{ farmer: FarmerProfile }>("/api/auth/me");
  const token = getSavedToken();
  if (token) saveSession(token, res.farmer);
  return res.farmer;
}

export async function updateMe(
  patch: Partial<FarmerProfile>
): Promise<FarmerProfile> {
  const res = await apiFetch<{ farmer: FarmerProfile }>("/api/auth/me", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  const token = getSavedToken();
  if (token) saveSession(token, res.farmer);
  return res.farmer;
}

export async function uploadPhotoBlob(
  blob: Blob
): Promise<{ photoKey: string; photoUrl: string }> {
  return apiFetch<{ photoKey: string; photoUrl: string }>("/api/photos", {
    method: "POST",
    headers: { "Content-Type": blob.type || "image/jpeg" },
    body: blob,
  });
}

export async function fetchBatches(): Promise<BatchDTO[]> {
  try {
    const res = await apiFetch<{ batches: BatchDTO[] }>("/api/batches");
    await cacheBatches(res.batches);
    return res.batches;
  } catch {
    return getCachedBatches();
  }
}

export async function createBatchOfflineAware(
  farmer: FarmerProfile,
  input: {
    variety: string;
    processMethod: ProcessMethod;
    harvestDate: string;
    cherryWeightKg: number;
    notes?: string;
  }
): Promise<{ batch: BatchDTO; queuedOffline: boolean }> {
  if (navigator.onLine) {
    try {
      const res = await apiFetch<{ batch: BatchDTO }>("/api/batches", {
        method: "POST",
        body: JSON.stringify(input),
      });
      await cacheSingleBatch(res.batch);
      return { batch: res.batch, queuedOffline: false };
    } catch {
      // fall through to offline queue
    }
  }

  const offlineSuffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  const localCode = `JP-BM-${input.harvestDate.replace(/-/g, "")}-${offlineSuffix}`;

  const now = new Date().toISOString();
  const derived = deriveBatchStatus(DEFAULT_STAGES);
  const localId = `local-${crypto.randomUUID()}`;
  const localBatch: BatchDTO = {
    id: localId,
    code: localCode,
    farmerId: farmer.id,
    variety: input.variety,
    processMethod: input.processMethod,
    status: derived.status,
    statusReason: derived.reason,
    harvestDate: input.harvestDate,
    packedDate: null,
    cherryWeightKg: input.cherryWeightKg,
    greenWeightKg: null,
    pricePerKg: null,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
    stages: DEFAULT_STAGES.map((d) => ({
      id: `${localId}-st-${d.stepOrder}`,
      batchId: localId,
      stepOrder: d.stepOrder,
      stageType: d.stageType,
      title: d.title,
      status: d.status,
      startedAt: d.stepOrder === 1 ? now : null,
      completedAt: null,
      notes: d.stepOrder === 1 && input.notes ? input.notes : null,
      photoKey: null,
      photoUrl: null,
      photoLat: null,
      photoLng: null,
      photoTakenAt: null,
    })),
    quality: {
      moisturePct: null,
      dryingDays: null,
      defectPct: null,
      source: "petani",
      measuredAt: null,
    },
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

  await cacheSingleBatch(localBatch);
  await enqueueOfflineOp({
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: "create_batch",
    createdAt: now,
    payload: { ...input, code: localCode },
  });

  return { batch: localBatch, queuedOffline: true };
}

export async function updateStageOfflineAware(
  currentBatch: BatchDTO,
  stageId: string,
  payload: Record<string, unknown>,
  photoBlob?: Blob | null
): Promise<{ batch: BatchDTO; queuedOffline: boolean }> {
  if (navigator.onLine) {
    try {
      const nextPayload = { ...payload };
      if (photoBlob) {
        const up = await uploadPhotoBlob(photoBlob);
        nextPayload.photoKey = up.photoKey;
      }
      const res = await apiFetch<{ batch: BatchDTO }>(
        `/api/batches/${encodeURIComponent(currentBatch.code)}/stages/${encodeURIComponent(stageId)}`,
        {
          method: "PATCH",
          body: JSON.stringify(nextPayload),
        }
      );
      await cacheSingleBatch(res.batch);
      return { batch: res.batch, queuedOffline: false };
    } catch {
      // fall through to offline queue
    }
  }

  const now = new Date().toISOString();
  const localPhotoUrl = photoBlob ? URL.createObjectURL(photoBlob) : null;
  const nextStages = currentBatch.stages.map((s) => {
    if (s.id !== stageId) return s;
    return {
      ...s,
      status: (payload.status as BatchDTO["stages"][number]["status"]) ?? s.status,
      notes: (payload.notes as string | null) ?? s.notes,
      photoUrl: localPhotoUrl ?? s.photoUrl,
      photoLat: (payload.photoLat as number | null) ?? s.photoLat,
      photoLng: (payload.photoLng as number | null) ?? s.photoLng,
      photoTakenAt: photoBlob ? now : s.photoTakenAt,
      completedAt:
        payload.status === "selesai" || payload.status === "gagal" ? now : null,
    };
  });

  const nextQuality = {
    moisturePct:
      (payload.moisturePct as number | null | undefined) ??
      currentBatch.quality?.moisturePct ??
      null,
    dryingDays:
      (payload.dryingDays as number | null | undefined) ??
      currentBatch.quality?.dryingDays ??
      null,
    defectPct:
      (payload.defectPct as number | null | undefined) ??
      currentBatch.quality?.defectPct ??
      null,
    source: currentBatch.quality?.source ?? ("petani" as const),
    measuredAt: now,
  };

  const derived = deriveBatchStatus(nextStages, nextQuality);
  const optimistic: BatchDTO = {
    ...currentBatch,
    status: derived.status,
    statusReason: derived.reason,
    updatedAt: now,
    stages: nextStages,
    quality: nextQuality,
  };

  await cacheSingleBatch(optimistic);
  await enqueueOfflineOp({
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: "update_stage",
    createdAt: now,
    code: currentBatch.code,
    stageId,
    payload,
    photoBlob: photoBlob ?? null,
  });

  return { batch: optimistic, queuedOffline: true };
}

export async function addCustomStage(
  code: string,
  title: string,
  notes?: string
): Promise<BatchDTO> {
  const res = await apiFetch<{ batch: BatchDTO }>(
    `/api/batches/${encodeURIComponent(code)}/stages`,
    { method: "POST", body: JSON.stringify({ title, notes }) }
  );
  await cacheSingleBatch(res.batch);
  return res.batch;
}

export async function syncPendingQueue(): Promise<{
  synced: number;
  remaining: number;
}> {
  if (!navigator.onLine) {
    const ops = await getPendingOps();
    return { synced: 0, remaining: ops.length };
  }

  const ops = await getPendingOps();
  let synced = 0;

  for (const op of ops) {
    try {
      if (op.kind === "create_batch") {
        const res = await apiFetch<{ batch: BatchDTO }>("/api/batches", {
          method: "POST",
          body: JSON.stringify(op.payload),
        });
        await cacheSingleBatch(res.batch);
      } else if (op.kind === "update_stage") {
        const payload = { ...op.payload };
        if (op.photoBlob) {
          const up = await uploadPhotoBlob(op.photoBlob);
          payload.photoKey = up.photoKey;
        }
        // Resolve real stage id if created offline
        const serverBatchRes = await apiFetch<{ batch: BatchDTO }>(
          `/api/batches/${encodeURIComponent(op.code)}`
        );
        const matchedStage =
          serverBatchRes.batch.stages.find((s) => s.id === op.stageId) ||
          serverBatchRes.batch.stages[0];
        if (matchedStage) {
          const updated = await apiFetch<{ batch: BatchDTO }>(
            `/api/batches/${encodeURIComponent(op.code)}/stages/${encodeURIComponent(matchedStage.id)}`,
            { method: "PATCH", body: JSON.stringify(payload) }
          );
          await cacheSingleBatch(updated.batch);
        }
      } else if (op.kind === "add_stage") {
        const updated = await apiFetch<{ batch: BatchDTO }>(
          `/api/batches/${encodeURIComponent(op.code)}/stages`,
          { method: "POST", body: JSON.stringify(op.payload) }
        );
        await cacheSingleBatch(updated.batch);
      }

      await removePendingOp(op.id);
      synced++;
    } catch {
      break;
    }
  }

  const left = await getPendingOps();
  return { synced, remaining: left.length };
}
