# Sate Ayam Ponorogo Mas Yudi — Web, Kasir POS & Dashboard Admin

Aplikasi web terpadu berbasis **TypeScript Monorepo** yang menggabungkan **Landing Page Dinamis & Artikel**, **Customer Self-Order (Dine-In QR Meja & Takeaway)**, **Terminal Kasir POS Real-time**, dan **Dashboard Admin (Clean Light Professional)** untuk **Sate Ayam Ponorogo Mas Yudi** (Pacet & Mojosari, Mojokerto).

> **Model Produk:** **Dedicated Instance per-UMKM (Non-SaaS)** — satu domain, satu database PostgreSQL, dan satu volume `/uploads` terisolasi per klien disertai skema maintenance. Route `/saas` dan `/register` publik sudah dihapus.

---

## Status Pengembangan Projek (Update Terakhir: Fase 3)

| Fase / Modul | Status | Ringkasan |
| --- | --- | --- |
| **Fase 1 — Fondasi Admin & Sinkronisasi** | Selesai | Tema *Clean Light Professional*, widget analitik `/dashboard`, `/reports` (Laba Rugi, BOM HPP, Export CSV), `/online-orders`, `/shifts`, transaksi atomik `SELECT ... FOR UPDATE`, toggle cepat & peringatan margin `/products`, opsi restock → pengeluaran. |
| **Security Hardening & Dedicated Deploy** | Selesai | Revokasi JWT `tokenVersion`, enkripsi AES-256-GCM kredensial Midtrans/Xendit, lockout login & rate limiter, cookie-only auth (`httpOnly`), edge role guard (`proxy.ts`), healthcheck DB real, volume persisten `uploads_data`, dan paket `deploy/`. |
| **Fase 2 — Operasional Lanjutan Admin** | Selesai | **Stock Opname Periodik** (`/opname` dengan mutasi khusus `penyesuaian_opname`), **Pelanggan & Catering** (`/customers` — DP, sisa piutang, direktori repeat order WA), dan **Audit Log Aktivitas** (`/audit-logs`). |
| **Export PDF Laporan Keuangan Formal A4** | Selesai | Endpoint `GET /api/v1/reports/statement` + pratinjau A4 terisolasi berbasis tabel akuntansi (Laba Rugi, Pembayaran, Kategori Biaya, Seluruh Produk, Lampiran Penjualan & Pengeluaran, Blok Tanda Tangan). |
| **Fase 3 — Self-Service, Kasir POS, Promo & Sync** | Selesai | Status toko real-time di `/cart`, mode **Dine-In QR Meja (`?mode=dine-in&meja=XX`)** & **Takeaway**, cek stok BOM (`max_qty`, sembunyikan HPP dari publik), perbaikan alur `Tunai` (`MENUNGGU_BAYAR`), stepper live di `/payment`, upgrade `/orders` (badge Meja/Ambil, Konfirmasi Lunas QRIS, Tiket Dapur, tab Selesai Hari Ini), upgrade `/terminal` (pengingat shift, preset uang pas, indikator BOM, tab **Tagihan Catering → `Sale` idempoten tanpa potong stok harian**), cetak thermal terisolasi `58mm`/`80mm`, **CRUD Promo & Banner** (`/promos` ↔ `PromoSlider`), dan tombol opsional **Tarik dari Menu Aktif** di `/cms`. |
| **Pengujian & Aktivasi QRIS Live (Midtrans / Xendit)** | **Ditunda** | Sengaja ditunda sampai seluruh penyempurnaan UI/UX sisi Kasir POS dan Customer Self-Service dari tim selesai difinalisasi. Selama masa tunggu, alur pembayaran QRIS berjalan aman melalui konfirmasi kasir (`POST /api/v1/payments/confirm/:nomorAntrean`). |

> **Peringatan untuk Tim:** Lihat catatan penundaan QRIS Live di [docs/roadmap-kasir-pos.md](docs/roadmap-kasir-pos.md), [docs/roadmap-customer-self-service.md](docs/roadmap-customer-self-service.md), dan [docs/roadmap-admin.md](docs/roadmap-admin.md).

---

## Teknologi Utama

- **Frontend (`frontend/`)**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Chart.js 4
- **Backend (`backend/`)**: Node.js, Express, TypeScript, Zod, JWT (`httpOnly` cookie + `tokenVersion`), AES-256-GCM, Server-Sent Events (SSE)
- **Database (`backend/prisma/`)**: PostgreSQL + Prisma ORM (port host **`5433`** via Docker Compose)
- **Deployment**: Docker Compose (`docker-compose.yml` & `deploy/docker-compose.client.yml`)

---

## Panduan Git (Clone, Pull & Update untuk Tim)

Repository resmi: `https://github.com/fariid-10/sate-ayam-ponorogo.git`

### 1. Clone Pertama Kali

```bash
git clone https://github.com/fariid-10/sate-ayam-ponorogo.git
cd sate-ayam-ponorogo

# Pindah ke branch pengembangan aktif (jika belum berada di dev)
git checkout dev
```

### 2. Mengambil Update Terbaru (`git pull`)

Setiap kali ada pembaruan dari tim, jalankan langkah berikut agar **kode, dependensi, dan skema database selalu sinkron**:

```bash
# 1. Pastikan working tree bersih (atau stash perubahan lokal dulu)
git status
# Jika perlu simpan sementara perubahan lokal:
# git stash

# 2. Ambil perubahan terbaru dari branch dev
git pull origin dev

# 3. Install ulang dependensi jika package.json berubah
npm --prefix backend install
npm --prefix frontend install

# 4. Pastikan container PostgreSQL aktif
docker compose up -d postgres

# 5. Terapkan migrasi database terbaru & generate ulang Prisma Client
# (Hentikan dulu server dev backend jika terkena error EPERM pada Windows!)
cd backend
npx prisma migrate deploy
npx prisma generate
cd ..

# 6. Jalankan ulang backend & frontend di 2 terminal terpisah
npm run dev:backend
npm run dev:frontend
```

> **Tip Windows:** Jika `npx prisma generate` menampilkan `EPERM: operation not permitted ... query_engine-windows.dll.node`, hentikan proses `npm run dev:backend` terlebih dahulu (`Ctrl+C`), jalankan ulang `npx prisma generate`, lalu nyalakan kembali backend-nya.

### 3. Mengirim Perubahan (Workflow Harian Tim)

```bash
git pull origin dev
# ... kerjakan fitur di branch sendiri atau dev ...
npm --prefix backend run typecheck
npm --prefix frontend run typecheck
npm --prefix frontend run lint
git add .
git commit -m "feat: deskripsi singkat perubahan"
git push origin dev
```

---

## Instalasi Lokal dari Nol

```bash
# 1. Salin file environment contoh (sesuaikan nilai rahasia di produksi)
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
# PowerShell (Windows):
# Copy-Item backend\.env.example backend\.env
# Copy-Item frontend\.env.example frontend\.env.local

# 2. Jalankan PostgreSQL (localhost:5433)
docker compose up -d postgres

# 3. Install dependensi
npm --prefix backend install
npm --prefix frontend install

# 4. Migrasi database & seed akun awal (mode bersih)
npm run db:generate
cd backend && npx prisma migrate deploy && cd ..
npm run db:seed

# Opsional: isi data contoh produk, stok & transaksi demo
# npm --prefix backend run prisma:seed -- --with-demo

# 5. Jalankan server dev
npm run dev:backend   # http://localhost:4000
npm run dev:frontend  # http://localhost:3000
```

**Akses Login (Manual via `/login`, tidak ditautkan di Header/Footer publik):**
- **Admin:** `admin@satemasyudi.com` / `password123` → `/dashboard`
- **Kasir:** `kasir@satemasyudi.com` / `password123` → `/terminal`

*(Segera ganti password default setelah deployment pertama!)*

---

## Peta Rute Aplikasi

| Area | Rute Utama | Keterangan |
| --- | --- | --- |
| **Publik & Customer** | `/`, `/artikel/[slug]`, `/cart`, `/payment` | Landing page dinamis dari CMS, QR Meja (`/cart?mode=dine-in&meja=04`), Takeaway + jam ambil, `PromoSlider` dinamis, dan pelacakan status dapur live. |
| **Kasir POS** | `/terminal`, `/orders`, `/shift` | Terminal transaksi walk-in + preset uang pas + **Tagihan Catering**, antrean real-time SSE + cetak tiket dapur & struk thermal `58mm`/`80mm`, serta buka/tutup shift & rekonsiliasi kas. |
| **Admin** | `/dashboard`, `/reports`, `/online-orders`, `/customers`, `/shifts`, `/inventory`, `/opname`, `/stock-logs`, `/products`, `/sales`, `/expenses`, `/cms`, `/promos`, `/settings`, `/audit-logs`, `/profile` | Operasional harian, laporan Laba Rugi PDF A4 & CSV, manajemen catering DP, stock opname, resep BOM, kontrol landing page, CRUD promo, kredensial terenkripsi Midtrans/Xendit, akun staf, & audit trail. |

---

## Struktur Direktori

```text
sate-ayam-ponorogo/
├── backend/                     # Express + TypeScript + Prisma + PostgreSQL
│   ├── prisma/
│   │   ├── schema.prisma        # Skema lengkap (Users, Inventory, BOM, Sales, Catering, PromoBanner, AuditLog, StoreSetting)
│   │   ├── migrations/          # Riwayat migrasi SQL PostgreSQL
│   │   └── seed.ts              # Seeder bersih & mode --with-demo
│   └── src/
│       ├── middlewares/         # Auth JWT/cookie + tokenVersion, roleMiddleware, rateLimiter, tenantResolver
│       └── modules/             # auth, profile, dashboard, inventory, products, sales, expenses, orders, payments, landing-cms, promos, reports, settings, customers, audit-logs
├── frontend/                    # Next.js 16 (App Router) + React 19 + Tailwind CSS v4
│   └── src/
│       ├── app/
│       │   ├── (customer)/      # Landing page, artikel, /cart, /payment
│       │   ├── (pos)/           # /terminal, /orders, /shift
│       │   ├── (admin)/         # Panel Admin lengkap (Clean Light Professional)
│       │   └── login/           # Login tunggal Admin & Kasir
│       ├── components/          # UI terpisah (ui, customer, pos, admin)
│       ├── lib/                 # Helper CMS, WhatsApp, Maps, & generator PDF A4 laporan keuangan
│       ├── services/            # Klien REST API (apiClient, cmsService, orderService, reportService)
│       └── proxy.ts             # Edge JWT & Role Gate
├── deploy/                      # Stack & backup script Dedicated Instance per-UMKM
├── docs/                        # Dokumentasi aktif & arsip docs/legacy/
└── docker-compose.yml           # PostgreSQL (5433), Backend (4000), Frontend (3000) + volume uploads_data
```

---

## Cek Kualitas & Build

```bash
npm --prefix backend run typecheck
npm --prefix backend run build
npm --prefix frontend run typecheck
npm --prefix frontend run lint
npm --prefix frontend run build
```

## Dokumentasi Terkait

- [Panduan Deploy Dedicated Instance per-UMKM](docs/deployment-per-umkm.md)
- [Roadmap & Fitur Role Admin](docs/roadmap-admin.md)
- [Roadmap Role Kasir POS](docs/roadmap-kasir-pos.md)
- [Roadmap Customer Self-Service](docs/roadmap-customer-self-service.md)
- [Kontrak API](docs/api-contract.md) · [Setup Guide](docs/setup-guide.md) · [Handoff Tim](HANDOFF_TIM.md)
- Arsip lama: `docs/legacy/PROJECT_OVERVIEW.md` & `docs/legacy/PROJECT_OVERVIEW.pdf`
