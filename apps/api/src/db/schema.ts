import { integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  phone: text("phone").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  farmName: text("farm_name").notNull().default("Kebun Kopi Keluarga"),
  village: text("village").notNull().default("Timang Gajah"),
  regency: text("regency").notNull().default("Bener Meriah, Aceh"),
  altitudeMdpl: integer("altitude_mdpl").notNull().default(1400),
  areaHa: real("area_ha").notNull().default(2.0),
  farmLat: real("farm_lat").notNull().default(4.7161),
  farmLng: real("farm_lng").notNull().default(96.8067),
  createdAt: text("created_at").notNull(),
});

export const batches = sqliteTable("batches", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  farmerId: text("farmer_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  variety: text("variety").notNull(),
  processMethod: text("process_method").notNull(),
  status: text("status").notNull(),
  statusReason: text("status_reason").notNull(),
  harvestDate: text("harvest_date").notNull(),
  packedDate: text("packed_date"),
  cherryWeightKg: real("cherry_weight_kg").notNull(),
  greenWeightKg: real("green_weight_kg"),
  pricePerKg: real("price_per_kg"),
  isDemo: integer("is_demo").notNull().default(0),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const stages = sqliteTable("stages", {
  id: text("id").primaryKey(),
  batchId: text("batch_id")
    .notNull()
    .references(() => batches.id, { onDelete: "cascade" }),
  stepOrder: integer("step_order").notNull(),
  stageType: text("stage_type").notNull(),
  title: text("title").notNull(),
  status: text("status").notNull(),
  startedAt: text("started_at"),
  completedAt: text("completed_at"),
  notes: text("notes"),
  photoKey: text("photo_key"),
  photoLat: real("photo_lat"),
  photoLng: real("photo_lng"),
  photoTakenAt: text("photo_taken_at"),
  createdAt: text("created_at").notNull(),
});

export const batchQuality = sqliteTable("batch_quality", {
  batchId: text("batch_id")
    .primaryKey()
    .references(() => batches.id, { onDelete: "cascade" }),
  moisturePct: real("moisture_pct"),
  dryingDays: integer("drying_days"),
  defectPct: real("defect_pct"),
  source: text("source").notNull().default("petani"),
  measuredAt: text("measured_at"),
});
