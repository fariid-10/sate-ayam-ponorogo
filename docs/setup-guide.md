# Panduan Setup Tim & Deployment — UMKM POS Ecosystem

Panduan ini menjelaskan langkah instalasi proyek **Sate Ayam Ponorogo Mas Yudi** pada laptop masing-masing anggota tim maupun server produksi. Untuk ringkasan serah-terima tim yang lebih lengkap, lihat [../HANDOFF_TIM.md](../HANDOFF_TIM.md).

---

## Prasyarat Sistem

- **Node.js** versi `20.x` atau lebih baru (`npm` terpasang)
- **PostgreSQL** versi `15+` atau **Docker Desktop** (direkomendasikan untuk menjalankan database otomatis di port host `5433`)

---

## Opsi A: Jalankan Database dengan Docker + Aplikasi Lokal (Direkomendasikan untuk Tim)

1. **Nyalakan container PostgreSQL (port host `5433`):**
   ```bash
   docker compose up -d postgres
   ```
   > Port `5433` dipilih pada `docker-compose.yml` (`5433:5432`) agar tidak bentrok dengan layanan PostgreSQL Windows lokal pada port `5432`.

2. **Siapkan konfigurasi environment:**
   Salin `.env.example` menjadi `.env` pada folder `backend/` dan `.env.local` pada folder `frontend/`:
   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env.local
   ```
   Pastikan `DATABASE_URL` di `backend/.env` menggunakan port **`5433`**:
   ```env
   DATABASE_URL="postgresql://postgres:password123@localhost:5433/db_sate_mas_yudi?schema=public"
   ```

3. **Install dependensi kedua paket:**
   ```bash
   npm --prefix backend install
   npm --prefix frontend install
   ```

4. **Jalankan migrasi tabel PostgreSQL & Seeder Data Awal:**
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```
   - Secara default, `npm run db:seed` berjalan dalam **mode bersih**: hanya membuat 2 akun (`admin@satemasyudi.com`, `kasir@satemasyudi.com`) dan 1 entri `landing_contents`, sedangkan tabel inventori, produk, penjualan, pengeluaran, dan artikel dibiarkan kosong.
   - Jika membutuhkan data simulasi untuk pengujian UI, jalankan:
     ```bash
     npm --prefix backend run prisma:seed -- --with-demo
     ```

5. **Jalankan Backend & Frontend di dua terminal terpisah:**
   - Terminal 1 (Backend Express API — Port `4000`):
     ```bash
     npm run dev:backend
     ```
   - Terminal 2 (Frontend Next.js — Port `3000`):
     ```bash
     npm run dev:frontend
     ```

---

## Opsi B: Jalankan Seluruh Stack dengan Docker Compose

```bash
docker compose up --build -d
```

- **Landing Page, Artikel & Self-Order Pelanggan:** `http://localhost:3000`
- **Login Admin & Kasir:** `http://localhost:3000/login`
- **Health Check Backend API:** `http://localhost:4000/api/health`

---

## Akun Default Hasil Seeder (`backend/prisma/seed.ts`)

| Peran | Email | Password | Halaman Tujuan |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@satemasyudi.com` | `password123` | `/dashboard` |
| **Kasir POS** | `kasir@satemasyudi.com` | `password123` | `/terminal` |

---

## Troubleshooting Umum

- **Login atau halaman Admin muncul `Permintaan gagal (500)`:** Pastikan server backend (`npm run dev:backend` pada port `4000`) sudah dijalankan sebelum mengakses `http://localhost:3000/login`.
- **Error `503` koneksi database:** Pastikan container Docker `sate_mas_yudi_db` menyala dan `backend/.env` menggunakan port `5433`.

---

## Pembagian Wilayah Kerja Git Antar 3 Developer

1. **Orang 1 (Customer, Artikel & Landing Page):**
   - `frontend/src/app/(customer)/`
   - `frontend/src/components/customer/`
   - `frontend/src/lib/cmsDefaults.ts` & `cmsServer.ts`
2. **Orang 2 (Kasir POS, QRIS Polling & Real-time Queue):**
   - `frontend/src/app/(pos)/`
   - `frontend/src/components/pos/`
   - `frontend/src/hooks/usePaymentPoll.ts` & `useRealtimePos.ts`
   - `backend/src/modules/orders/` & `backend/src/modules/payments/`
3. **Orang 3 (Admin Dashboard, Inventori BOM, Keuangan, Akun & CMS):**
   - `frontend/src/app/(admin)/`
   - `frontend/src/components/admin/`
   - `backend/src/modules/{auth,profile,dashboard,inventory,products,sales,expenses,landing-cms,reports}/`
