# PRD — JejakPanen: dari Demo ke Production

> Status dokumen: v1.0 — 3 Desember 2026
> Penulis: tim Kelompok 5 HCI (USK) + Jarvis
> Tujuan dokumen ini: arah pengembangan aplikasi JejakPanen sampai **benar-benar bisa production** — bukan sekadar demo yang terlihat jadi.

---

## 1. Ringkasan

**JejakPanen** adalah aplikasi traceability (ketertelusuran) kopi untuk petani di Bener Meriah, Aceh. Petani mencatat perjalanan batch kopi dari petik → jemur → olah → kemas → QR. Pembeli memindai QR di kemasan dan melihat asal, proses, serta parameter kualitas batch tersebut.

**Dua sisi produk:**
- **Farmer app** — petani membuat batch, mencatat tiap tahapan (dengan foto + GPS), melihat riwayat batch, dan menghasilkan QR.
- **Buyer verification web** — halaman verifikasi yang dibuka pembeli lewat QR. Satu halaman, tanpa navigasi ke mana-mana.

**Target pengguna:** petani kopi Bener Meriah (khususnya petani kecil) dan penikmat kopi (specialty + kasual) yang ingin tahu asal kopinya.

---

## 2. Keadaan saat ini (JUJUR — ini demo, bukan production)

Aplikasi yang ada sekarang adalah **prototipe demo untuk tugas kuliah HCI**. Dibangun cepat dalam satu hari. Banyak bagian yang **cacat beneran** dan TIDAK BOLEH diklaim sebagai produk jadi.

### 2.1 Cacat PWA (aplikasi web)

| # | Cacat | Dampak |
|---|-------|--------|
| P1 | **Data batch ada di URL** (`?batch=base64 JSON`). Siapa pun bisa mengedit URL dan memalsukan batch. Tidak ada server, tidak ada database. | "Verifikasi" tidak memverifikasi apa-apa. Klaim "Terverifikasi" / "100% Arabika" di halaman buyer adalah klaim kosong. |
| P2 | **Tidak ada foto bukti.** Halaman buyer menampilkan ilustrasi SVG, bukan foto asli proses. Form petani tidak punya input foto. | "Bukti foto" yang dijanjikan di dokumen tidak ada. |
| P3 | **Tombol palsu.** Ada tombol berlabel "simulasi" (contoh: "Salin Tautan · simulasi"). Tombol yang tidak benar-benar bekerja = aplikasi bodong. | Kepercayaan pengguna runtuh begitu ketahuan. |
| P4 | **Login hanya ada di Figma.** Tidak ada autentikasi di PWA. Siapa pun bisa mengaku petani siapa pun. | Tidak ada akuntabilitas data. |
| P5 | **Tidak ada mekanisme ekonomi.** Tidak ada harga, transaksi, atau peran pengepul. Klaim "bayar 2x lipat" hanya kutipan literatur, bukan hasil ukur. | Nilai bisnis tidak terbukti. |
| P6 | **Angka tidak konsisten antar artefak.** Contoh batch di dokumen (005) vs PWA (004), tanggal roast dan kadar gula berbeda antara Figma dan PWA. | Dosen/pengguna yang teliti langsung menemukan kontradiksi. |
| P7 | **UI jelek / tidak rapi.** Tampilan web PWA kasar, tidak sesuai standar desain Figma. | Kesan pertama buruk; demo di depan dosen terasa "asal jadi". |
| P8 | **Service worker pernah merusak navigasi antar-batch** (sudah diperbaiki di SW v2/v8, tapi menandakan arsitektur offline yang rapuh). | Risiko regresi setiap rilis. |

### 2.2 Cacat Figma prototype

| # | Cacat | Dampak |
|---|-------|--------|
| F1 | **Tombol tidak bisa ditekan.** Sebagian tombol di prototype tidak merespons klik. | Flow demo macet di depan dosen. |
| F2 | **Tidak ada tombol kembali (back).** Pengguna yang salah langkah tidak bisa mundur. | Navigasi buntu; pengguna terjebak di satu layar. |
| F3 | **Navbar tidak berubah apa-apa saat diklik.** Tab bawah (Beranda / Riwayat / Profil) tidak berpindah layar. | Navigasi utama mati — aplikasi terasa statis. |
| F4 | Beberapa frame terkunci / placeholder (contoh: tab Profil di layar 01b mengarah ke placeholder). | Alur tidak utuh. |

### 2.3 Yang SUDAH benar (jangan dirusak saat perbaikan)

- Arsitektur dua sisi (farmer + buyer) dengan domain terpisah — sudah benar secara konsep.
- 5 skenario batch (bagus / gagal / pending / kualitas rendah / baru dimulai) — cakupan skenario sudah bagus.
- Alur petani: pending di tiap tahap + lanjut kapan saja — sudah sesuai revisi dosen.
- GPS kebun sudah benar (4.7161° N, 96.8067° E).
- Buyer page standalone, tanpa embed dan tanpa navigasi keluar — sudah benar.

---

## 3. Definisi "Production"

Aplikasi dinyatakan **production-ready** hanya jika SEMUA kriteria ini terpenuhi:

1. **Data di server, bukan di URL.** Batch tersimpan di database (Neon Postgres). QR hanya berisi ID batch, bukan seluruh data.
2. **Verifikasi benar-benar memverifikasi.** Halaman buyer mengambil data dari server berdasarkan ID batch. Batch yang tidak ada di server = "Batch tidak ditemukan". Tidak ada cara memalsukan batch lewat edit URL.
3. **Foto bukti asli.** Tiap tahap wajib/opsional foto (kamera geotag) yang tersimpan dan tampil di halaman buyer.
4. **Login petani nyata.** Petani login (akun + kata sandi / SSO). Batch terikat ke akun petani. Tidak ada yang bisa mengaku petani lain.
5. **Semua tombol bekerja.** Tidak ada tombol "simulasi", tidak ada tombol mati. Tombol yang belum siap = tidak ditampilkan.
6. **Navigasi lengkap.** Ada tombol kembali di semua layar detail. Navbar berpindah layar dengan benar.
7. **Angka konsisten.** Satu sumber data contoh (single source of truth) untuk semua artefak (dokumen, Figma, PWA).
8. **UI sesuai Figma.** PWA mengimplementasikan desain Figma dengan rapi (bukan sekadar "mirip").
9. **Offline-first yang benar.** Petani bisa mencatat tanpa internet (lahan sering tanpa sinyal), sinkronisasi saat online, status sinkronisasi jelas (pending / berhasil / gagal).
10. **Mekanisme ekonomi minimal.** Harga per kg tercatat per batch; ada peran pengepul/roastery sebagai pembeli batch (minimal sebagai data, bukan sekadar teks).

---

## 4. Arsitektur target

```
┌─────────────────┐      ┌─────────────────┐      ┌──────────────────┐
│  Farmer app     │      │  Buyer web      │      │  Admin (nanti)   │
│  (PWA, mobile)  │      │  (web, QR)      │      │  (web)           │
└────────┬────────┘      └────────┬────────┘      └────────┬─────────┘
         │  HTTPS (REST)          │  HTTPS (read-only)     │
         └────────────┬───────────┴────────────┬───────────┘
                      ▼                        ▼
              ┌──────────────────────────────────────┐
              │  API server (Node/Next.js)           │
              │  - auth (JWT/session)                │
              │  - CRUD batch + tahapan + foto       │
              │  - verifikasi batch (public read)    │
              └──────────────┬───────────────────────┘
                             ▼
              ┌──────────────────────────────────────┐
              │  Neon Postgres                       │
              │  - users (petani, pengepul, admin)   │
              │  - batches, stages, photos, prices   │
              └──────────────────────────────────────┘
              ┌──────────────────────────────────────┐
              │  Object storage (foto)               │
              │  - foto tahapan (terkompresi)        │
              └──────────────────────────────────────┘
```

**Stack yang dipakai saat ini (demo):** HTML + CSS + JS murni, tanpa build step, deploy Cloudflare Pages.
**Stack target (production):** tetap ringan (boleh tetap tanpa framework berat), tapi dengan API server + Neon Postgres + object storage untuk foto. Jangan over-engineering: satu API kecil lebih baik daripada monorepo framework yang tidak selesai.

---

## 5. Skema data (Neon Postgres) — rancangan awal

```sql
-- Pengguna
users (
  id UUID PK,
  role TEXT,            -- 'petani' | 'pengepul' | 'admin'
  nama TEXT NOT NULL,
  no_hp TEXT UNIQUE,
  password_hash TEXT,   -- argon2/bcrypt; JANGAN simpan plaintext
  kebun_nama TEXT,      -- untuk petani
  kebun_lat DOUBLE, kebun_lng DOUBLE,
  created_at TIMESTAMPTZ
);

-- Batch kopi
batches (
  id UUID PK,
  kode TEXT UNIQUE NOT NULL,   -- contoh: JP-BM-20261119-004
  petani_id UUID FK -> users,
  status TEXT,                 -- 'baru_dimulai' | 'berjalan' | 'pending' | 'selesai' | 'gagal' | 'dibatalkan'
  varietas TEXT,               -- Arabika Gayo, dsb.
  metode_olahan TEXT,          -- Full Wash | Honey | Natural
  tanggal_panen DATE,
  tanggal_roast DATE,
  berat_kg NUMERIC,
  harga_per_kg NUMERIC,       -- NULL sampai ada transaksi
  created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ
);

-- Tahapan per batch (petik, jemur, olah, kemas, ...)
stages (
  id UUID PK,
  batch_id UUID FK -> batches,
  nama TEXT NOT NULL,          -- 'petik' | 'jemur' | 'olah' | 'kemas' | custom
  urutan INT,
  status TEXT,                 -- 'belum' | 'berjalan' | 'selesai' | 'gagal' | 'pending'
  tanggal_mulai DATE, tanggal_selesai DATE,
  catatan TEXT,
  foto_url TEXT,               -- URL object storage
  foto_lat DOUBLE, foto_lng DOUBLE,  -- geotag foto
  created_at TIMESTAMPTZ
);

-- Parameter kualitas (diukur, bukan dikarang)
quality (
  batch_id UUID PK FK -> batches,
  kadar_air_pct NUMERIC,       -- moisture, %
  lama_jemur_hari INT,
  defect_pct NUMERIC,
  ketinggian_mdpl INT,
  roast_level TEXT,            -- light | medium | dark
  gula_brix NUMERIC,
  kafein_mg NUMERIC,
  sumber TEXT,                 -- 'ukur_petani' | 'lab' | 'demo'
  diukur_pada TIMESTAMPTZ
);

-- Verifikasi publik (anti-pemalsuan)
-- QR hanya berisi: https://verifikasi.jejakpanen.id/b/<kode>
-- Server cek kode di tabel batches. Tidak ada = "Batch tidak ditemukan".
```

**Aturan keras:**
- QR **hanya berisi kode batch**, bukan data batch.
- Halaman buyer **hanya baca** (read-only). Tidak ada tombol aksi selain berbagi.
- Foto disimpan terkompresi (petani di lahan sering memakai HP murah + sinyal lemah).
- Semua tanggal memakai zona waktu Asia/Jakarta, format ISO di API.

---

## 6. Roadmap ke production

### Fase 0 — Perbaiki yang cacat (sekarang, sebelum demo)
- [ ] Figma: perbaiki semua tombol yang tidak merespons; tambah tombol kembali di semua layar detail; perbaiki navbar (tiap tab pindah layar).
- [ ] PWA: hapus semua tombol "simulasi"; ganti label "Terverifikasi" → "Data dicatat petani" (jujur sampai ada verifikasi server).
- [ ] Samakan data contoh di semua artefak (satu kode batch + satu set angka yang sama di dokumen, Figma, PWA).

### Fase 1 — Backend minimal (Neon)
- [ ] Buat project Neon Postgres; jalankan skema di atas (tabel users, batches, stages, quality).
- [ ] API server minimal: `POST /api/batches`, `GET /api/batches/:kode`, `POST /api/batches/:kode/stages`, `POST /api/auth/login`.
- [ ] Migrasi 5 batch demo dari URL-JSON ke database (seed).
- [ ] QR diubah: hanya berisi kode batch (`/b/<kode>`).

### Fase 2 — Auth + foto
- [ ] Login petani (email/no HP + kata sandi, hash argon2/bcrypt).
- [ ] Upload foto tahapan (kompresi di client sebelum upload; simpan ke object storage).
- [ ] Halaman buyer menampilkan foto asli tiap tahap + geotag.

### Fase 3 — Offline-first yang benar
- [ ] Farmer app simpan draft batch + tahapan di IndexedDB saat offline.
- [ ] Antrean sinkronisasi: status per batch (pending / tersinkron / gagal) terlihat jelas.
- [ ] Conflict handling sederhana: server menang untuk data yang sudah tersinkron; draft lokal tidak menimpa data server tanpa konfirmasi.

### Fase 4 — Ekonomi + verifikasi pihak ketiga (opsional, setelah inti stabil)
- [ ] Harga per kg + status transaksi (ditawar / terjual) per batch.
- [ ] Peran pengepul/roastery: bisa melihat batch yang tersedia dan mengajukan penawaran.
- [ ] Verifikasi lab (opsional): parameter kualitas yang diukur lab ditandai `sumber='lab'`.

### Fase 5 — Kualitas rilis
- [ ] E2E test otomatis untuk alur utama (buat batch → isi tahap → QR → verifikasi).
- [ ] Audit tombol (tidak ada tombol mati) sebelum tiap rilis.
- [ ] Satu sumber data contoh untuk semua artefak (dokumen, Figma, PWA, seed DB).

---

## 7. Yang TIDAK dilakukan

- Tidak ada klaim "Terverifikasi" sebelum ada server yang memverifikasi.
- Tidak ada data palsu yang disajikan sebagai data nyata. Data demo harus berlabel demo.
- Tidak ada fitur baru sebelum cacat Fase 0 diperbaiki (jangan menumpuk fitur di atas fondasi cacat).
- Tidak ada password plaintext di database, tidak ada secret di repo.

---

## 8. Tautan

- Repo ini: `https://github.com/dezzorigin/jejakpanen`
- Live demo (saat ini): buyer `https://jejakpanen-verifikasi.pages.dev/`, farmer `https://jejakpanen-buyer.pages.dev/petani`
- Figma: `https://www.figma.com/design/fmK5eDmM9JrBI7ME8jXfUZ/JejakPanen`
- Mural: board "Kelas B Kelompok 5 Project"

---

## 9. Riwayat

- 3 Des 2026 — v1.0: dibuat dari keadaan demo yang jujur (PWA + Figma cacat), sebagai arah ke production dengan Neon.
