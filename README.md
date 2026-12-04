# Sate Ayam Ponorogo Mas Yudi — UMKM POS Ecosystem

Ekosistem web terpadu berbasis **TypeScript Monorepo** yang menggabungkan **Landing Page Dinamis & Artikel UMKM**, **Pemesanan Mandiri Pelanggan (Self-Order QRIS)**, **Terminal Kasir Point of Sale (POS) Real-time**, serta **Dashboard Admin Monokrom untuk Manajemen Stok Resep (BOM), Keuangan & Kontrol Website** untuk **Sate Ayam Ponorogo Mas Yudi** (Pacet & Mojosari, Mojokerto).

> Untuk panduan serah-terima tim lengkap, silakan baca **[HANDOFF_TIM.md](HANDOFF_TIM.md)**.

---

## Arsitektur & Teknologi Utama

Seluruh sistem disatukan dalam satu bahasa pemrograman (**TypeScript**) agar mudah dikembangkan secara modular oleh tim 3 developer tanpa konflik:

- **Frontend (`frontend/`)**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Chart.js 4
- **Backend (`backend/`)**: Node.js, Express, TypeScript, Zod, JWT + Cookie Auth, Server-Sent Events (SSE)
- **Database (`backend/prisma/`)**: PostgreSQL + Prisma ORM (mendukung `store_id` multi-tenant & transaksi atomik `SELECT ... FOR UPDATE`), berjalan pada port host **`5433`** via `docker-compose.yml`
- **Infrastruktur**: Docker Compose (`docker-compose.yml`) & GitHub Actions CI/CD (`.github/workflows/deploy.yml`)

---

## Struktur Direktori Monorepo

```text
sate-ayam-ponorogo/
├── HANDOFF_TIM.md               # Panduan serah-terima & menjalankan proyek untuk tim lain
├── docs/
│   ├── api-contract.md          # Kontrak endpoint REST API & JSON antar 3 developer
│   └── setup-guide.md           # Panduan instalasi lokal, Docker, & akun default
├── frontend/                    # Aplikasi Web Utama (Next.js 16 + TypeScript)
│   ├── public/
│   │   ├── images/              # Logo & aset operasional dashboard/POS
│   │   └── sounds/              # Direktori audio notifikasi kasir
│   └── src/
│       ├── app/
│       │   ├── (marketing)/     # Halaman informasi platform POS SaaS (/saas)
│       │   ├── (customer)/      # [Orang 1] Landing Page (/), Artikel (/artikel/[slug]), Self-Order (/cart), QRIS (/payment)
│       │   ├── (pos)/           # [Orang 2] Terminal Kasir (/terminal), Antrean (/orders), Shift (/shift)
│       │   ├── (admin)/         # [Orang 3] Dashboard, Kontrol Website (/cms), Akun (/settings), Inventori, Mutasi, Produk BOM, Penjualan, Pengeluaran
│       │   └── login/           # Halaman login tunggal Admin & Kasir (/login)
│       ├── components/          # Komponen UI terpisah per wilayah (ui, customer, pos, admin)
│       ├── hooks/               # Custom hooks (useAuth, usePaymentPoll, useRealtimePos)
│       ├── lib/                 # Helper publik CMS, normalisasi WhatsApp & Google Maps embed
│       ├── services/            # Klien REST API (apiClient, cmsService, orderService, reportService)
│       └── types/               # Definisi tipe TypeScript bersama (product, order, tenant)
├── backend/                     # REST API, Logika Bisnis BOM & Webhook (Express + Prisma PostgreSQL)
│   ├── prisma/
│   │   ├── schema.prisma        # Skema tabel PostgreSQL (Users, Inventory, Products BOM, Sales, Expenses, Orders, Shifts, LandingContent, WebsiteArticle)
│   │   └── seed.ts              # Seeder bersih default (2 akun + CMS awal); gunakan --with-demo untuk data contoh
│   └── src/
│       ├── config/              # Konfigurasi Prisma DB, Payment Gateway, & Real-time SSE broadcaster
│       ├── middlewares/         # Validasi JWT/Cookie, pembatasan role Admin vs Kasir, & resolver store_id
│       ├── modules/             # Modul fitur (auth, profile, dashboard, inventory, products, sales, expenses, orders, payments, landing-cms, reports)
│       ├── utils/               # Helper format Rupiah, asyncHandler, generator invoice/antrean, & verifikasi webhook
│       └── server.ts            # Entry point server Express (Port 4000)
└── docker-compose.yml           # Orkestrasi PostgreSQL (5433:5432), Backend API (4000), dan Frontend Next.js (3000)
```

---

## Fitur Utama

1. **Landing Page Pelanggan, Artikel & Peta Interaktif (`/` & `/artikel/[slug]`)**
   - Hero section autentik Sate Ayam Ponorogo, etalase paket menu, artikel/berita usaha, dan tautan WhatsApp yang dikendalikan penuh dari Admin (`/cms`).
   - Peta interaktif cabang dengan kombinasi *hover zoom* halus, tombol manual `+` / `-` / `Reset`, serta URL Google Maps yang dapat ditambah dan diubah dinamis.
   - Pemesanan mandiri (`/cart` & `/payment`) dengan webhook QRIS otomatis dan cadangan pesan langsung ke WhatsApp.
2. **Terminal Kasir POS & Antrean Real-time (`/terminal`, `/orders`, `/shift`)**
   - Input transaksi cepat dengan *touch numpad*, cetak struk *thermal*, manajemen buka/tutup shift kasir, dan peringatan suara otomatis saat pesanan web masuk.
3. **Dashboard Admin Monokrom, Resep BOM, Keuangan & Kontrol Website (`/dashboard`, `/cms`, `/settings`, `/inventory`, `/products`, `/sales`, `/expenses`)**
   - Desain monokrom bersih (hitam, putih, abu netral) dengan grafik **Chart.js** (**Pemasukan vs Pengeluaran**, tren **Mingguan / Bulanan / Tahunan**, serta rekomendasi **Auto-Insight**).
   - Pusat Kontrol Website (`/cms`) khusus role **Admin** untuk mengelola WhatsApp tujuan & pesan default, Hero, Lokasi & Google Maps Auto-Embed, CRUD Artikel (Draft/Terbit), Tentang Kami, Keunggulan, dan Etalase Menu.
   - Pemotongan stok bahan & tusukan otomatis berbasis komposisi **Bill of Materials (BOM)** dalam transaksi database atomik disertai pratinjau kecukupan stok secara *real-time*.

---

## Cara Menjalankan Proyek Secara Cepat

Lihat panduan lengkap tim di [HANDOFF_TIM.md](HANDOFF_TIM.md), instalasi di [docs/setup-guide.md](docs/setup-guide.md), dan kontrak API di [docs/api-contract.md](docs/api-contract.md).

```bash
# 1. Jalankan database PostgreSQL via Docker (Port host 5433)
docker compose up -d postgres

# 2. Install dependensi & salin .env.example ke .env (backend & frontend)
npm --prefix backend install
npm --prefix frontend install

# 3. Generate Prisma client, migrasi skema, & isi akun + CMS awal (mode bersih)
npm run db:generate
npm run db:migrate
npm run db:seed

# Opsional jika ingin mengisi data demo penjualan & produk:
# npm --prefix backend run prisma:seed -- --with-demo

# 4. Jalankan Backend API (http://localhost:4000) & Frontend Web (http://localhost:3000) di 2 terminal terpisah
npm run dev:backend
npm run dev:frontend
```

**Kredensial Default:**
- **Admin:** `admin@satemasyudi.com` / `password123` (masuk ke `/dashboard` & `/cms`)
- **Kasir:** `kasir@satemasyudi.com` / `password123` (masuk ke `/terminal`)
