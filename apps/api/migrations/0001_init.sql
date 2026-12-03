-- JejakPanen D1 Schema (SQLite)
-- Migration 0001: users, batches, stages, batch_quality

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  farm_name TEXT NOT NULL DEFAULT 'Kebun Kopi Keluarga',
  village TEXT NOT NULL DEFAULT 'Timang Gajah',
  regency TEXT NOT NULL DEFAULT 'Bener Meriah, Aceh',
  altitude_mdpl INTEGER NOT NULL DEFAULT 1400,
  area_ha REAL NOT NULL DEFAULT 2.0,
  farm_lat REAL NOT NULL DEFAULT 4.7161,
  farm_lng REAL NOT NULL DEFAULT 96.8067,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS batches (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  farmer_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  variety TEXT NOT NULL,
  process_method TEXT NOT NULL,
  status TEXT NOT NULL,
  status_reason TEXT NOT NULL,
  harvest_date TEXT NOT NULL,
  packed_date TEXT,
  cherry_weight_kg REAL NOT NULL,
  green_weight_kg REAL,
  price_per_kg REAL,
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_batches_farmer ON batches(farmer_id);
CREATE INDEX IF NOT EXISTS idx_batches_code ON batches(code);

CREATE TABLE IF NOT EXISTS stages (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES batches(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  stage_type TEXT NOT NULL,
  title TEXT NOT NULL,
  status TEXT NOT NULL,
  started_at TEXT,
  completed_at TEXT,
  notes TEXT,
  photo_key TEXT,
  photo_lat REAL,
  photo_lng REAL,
  photo_taken_at TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_stages_batch ON stages(batch_id);

CREATE TABLE IF NOT EXISTS batch_quality (
  batch_id TEXT PRIMARY KEY REFERENCES batches(id) ON DELETE CASCADE,
  moisture_pct REAL,
  drying_days INTEGER,
  defect_pct REAL,
  source TEXT NOT NULL DEFAULT 'petani',
  measured_at TEXT
);
