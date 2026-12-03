# JejakPanen

PWA traceability kopi Bener Meriah, Aceh — petani mencatat perjalanan batch kopi dari petik sampai kemas, pembeli memindai QR di kemasan untuk melihat asal dan kualitasnya.

Proyek HCI Kelompok 5, Kelas B — Universitas Syiah Kuala.

> **Status: DEMO.** Aplikasi ini masih prototipe tugas kuliah dan memiliki cacat nyata (data di URL, tanpa backend, tanpa foto bukti, sebagian tombol Figma tidak bekerja). Baca [`prd.md`](prd.md) untuk arah lengkap menuju production.

## Struktur

```
apps/
  buyer/    # Halaman verifikasi pembeli (standalone, dibuka lewat QR)
  farmer/   # Aplikasi petani (buat batch, catat tahapan, hasilkan QR)
prd.md      # Product Requirements Document — arah ke production
```

## Live demo

- Buyer: https://jejakpanen-verifikasi.pages.dev/
- Farmer: https://jejakpanen-buyer.pages.dev/petani

## Menjalankan lokal

Kedua aplikasi adalah situs statis (HTML + CSS + JS, tanpa build step). Jalankan server statis apa pun dari folder aplikasinya, contoh:

```bash
cd apps/buyer && python3 -m http.server 8000
cd apps/farmer && python3 -m http.server 8001
```

## Batch demo

| Kode | Status |
|---|---|
| `JP-BM-20261119-004` | Bagus |
| `JP-BM-20261115-002` | Gagal — ditolak |
| `JP-BM-20261122-006` | Pending (jemur berjalan) |
| `JP-BM-20261110-001` | Kualitas rendah |
| `JP-BM-20261124-007` | Baru dimulai |

Buka buyer dengan `?demo=<KODE>` untuk melihat tiap skenario, contoh: `https://jejakpanen-verifikasi.pages.dev/?demo=JP-BM-20261115-002`.

## Catatan penting

- Data batch demo saat ini **disimpan di URL** (`?batch=base64 JSON`) — ini sengaja untuk demo dan **tidak aman untuk production**. QR di production hanya boleh berisi kode batch; data diambil dari server. Lihat `prd.md` bagian 2.1 (P1) dan bagian 5 (skema Neon).
- Label "Terverifikasi" di halaman buyer adalah klaim demo, bukan verifikasi nyata.
