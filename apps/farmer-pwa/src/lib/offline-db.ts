import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { BatchDTO } from "@jejakpanen/shared";

export type OfflineOp =
  | {
      id: string;
      kind: "create_batch";
      createdAt: string;
      payload: {
        code: string;
        variety: string;
        processMethod: BatchDTO["processMethod"];
        harvestDate: string;
        cherryWeightKg: number;
        notes?: string;
      };
    }
  | {
      id: string;
      kind: "update_stage";
      createdAt: string;
      code: string;
      stageId: string;
      payload: Record<string, unknown>;
      photoBlob?: Blob | null;
    }
  | {
      id: string;
      kind: "add_stage";
      createdAt: string;
      code: string;
      payload: { title: string; notes?: string };
    };

interface JejakPanenDB extends DBSchema {
  batches: {
    key: string;
    value: BatchDTO;
  };
  queue: {
    key: string;
    value: OfflineOp;
  };
}

let dbPromise: Promise<IDBPDatabase<JejakPanenDB>> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB<JejakPanenDB>("jejakpanen-farmer-v2", 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("batches")) {
          db.createObjectStore("batches", { keyPath: "code" });
        }
        if (!db.objectStoreNames.contains("queue")) {
          db.createObjectStore("queue", { keyPath: "id" });
        }
      },
    });
  }
  return dbPromise;
}

export async function cacheBatches(items: BatchDTO[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction("batches", "readwrite");
  for (const item of items) {
    await tx.store.put(item);
  }
  await tx.done;
}

export async function cacheSingleBatch(item: BatchDTO): Promise<void> {
  const db = await getDb();
  await db.put("batches", item);
}

export async function getCachedBatches(): Promise<BatchDTO[]> {
  const db = await getDb();
  const list = await db.getAll("batches");
  return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function enqueueOfflineOp(op: OfflineOp): Promise<void> {
  const db = await getDb();
  await db.put("queue", op);
}

export async function getPendingOps(): Promise<OfflineOp[]> {
  const db = await getDb();
  const ops = await db.getAll("queue");
  return ops.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function removePendingOp(id: string): Promise<void> {
  const db = await getDb();
  await db.delete("queue", id);
}

export async function clearLocalCache(): Promise<void> {
  const db = await getDb();
  await db.clear("batches");
  await db.clear("queue");
}
