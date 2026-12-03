# JejakPanen v2

Aplikasi ketertelusuran kopi Arabika Gayo Bener Meriah, Aceh. Dibangun ulang dari nol dengan arsitektur **100% Cloudflare (Workers + D1 + R2)** dan **2 domain terpisah** agar PWA Petani tidak pernah bentrok dengan tautan QR Pembeli.

## Struktur Monorepo

```text
packages/
  shared/        # State machine status batch, Zod schemas, & shared Agri-Glassmorphism tokens.css
apps/
  api/           # Cloudflare Workers (Hono) + D1 (SQL) + R2 (Storage Foto)
  farmer-pwa/    # Domain 1: PWA Petani (installable, offline-first, Liquid Glass 3-tab nav, Side Drawer)
  buyer-web/     # Domain 2: Web Verifikasi Pembeli (/b/:kode, read-only, tanpa login, tanpa install)
```

## Menjalankan Lokal

Pastikan Node 20+ terpasang, lalu jalankan di 3 terminal terpisah:

```bash
npm install

# 1. Terapkan migrasi Cloudflare D1 lokal & jalankan API Worker (port 8787)
npm --workspace @jejakpanen/api run db:migrate:local
npm run dev:api

# 2. Jalankan PWA Petani — Domain 1 (port 5173)
npm run dev:farmer

# 3. Jalankan Web Verifikasi Pembeli — Domain 2 (port 5174)
npm run dev:buyer
```

## Akun & Batch Demo Bawaan

API otomatis melakukan seed 1 akun petani demo dan 5 skenario batch konsisten di Cloudflare D1:

- **Akun Demo Petani:** No HP `081234567890`, Kata Sandi `kopi` (atau tekan tombol **Masuk Cepat Akun Demo**). Siapa pun juga bisa mendaftar akun baru langsung tanpa OTP.
- **5 Skenario Batch (`/b/<KODE>` di Domain Pembeli):**
  - `JP-BM-20261119-004` — Selesai (Siap Jual)
  - `JP-BM-20261115-002` — Gagal (Ditolak, kadar air 18%)
  - `JP-BM-20261122-006` — Berjalan (Olah & Jemur)
  - `JP-BM-20261110-001` — Kualitas Rendah (kadar air 14%, cacat 8%)
  - `JP-BM-20261124-007` — Berjalan (Baru dimulai tahap Petik)

## Deploy ke Cloudflare (Produksi)

1. Buat D1 database (`npx wrangler d1 create jejakpanen-db`) dan R2 bucket (`npx wrangler r2 bucket create jejakpanen-photos`), lalu isi `database_id` di `apps/api/wrangler.jsonc`.
2. Jalankan `npm --workspace @jejakpanen/api run db:migrate:remote` dan `npm --workspace @jejakpanen/api run deploy`.
3. Set `VITE_API_URL` & `VITE_BUYER_URL` saat build `apps/farmer-pwa` dan `VITE_API_URL` saat build `apps/buyer-web`, lalu deploy keduanya ke 2 domain terpisah via `wrangler deploy`.
