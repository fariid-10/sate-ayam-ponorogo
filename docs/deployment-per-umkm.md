# Panduan Deployment & Skema Maintenance Per-UMKM (Dedicated Instance)

Dokumen ini adalah SOP operasional untuk menjual dan merawat paket **Bundle Landing Page + Self-Order + POS + Dashboard Admin** dengan model **1 UMKM = 1 Domain + 1 Database Terpisah + Biaya Setup & Maintenance**.

---

## 1. Prinsip Utama: 1 Core Repo → Banyak Instance Terisolasi

- **Jangan** copy-paste kode menjadi banyak repository terpisah.
- Semua klien dijalankan dari **1 Core Repository** ini; yang membedakan antar klien hanya:
  1. File `.env` klien (`CLIENT_SLUG`, `CLIENT_PORT`, `CLIENT_DOMAIN`, `DB_PASSWORD`, `JWT_SECRET`, `ENCRYPTION_KEY`).
  2. Container & volume **PostgreSQL terpisah** (100% isolasi omzet, resep BOM, & kredensial Midtrans/Xendit).
  3. Volume **`uploads_data`** terpisah (foto logo, menu, & artikel tidak akan hilang saat rebuild/update).

---

## 2. Checklist Onboarding Klien Baru (< 15 Menit)

### Langkah 1 — Domain & DNS
1. Arahkan DNS **A Record** domain klien (mis. `klienbaru.com` & `www.klienbaru.com`) ke IP publik VPS Anda.

### Langkah 2 — Siapkan File `.env` Klien
```bash
mkdir -p deploy/clients/klienbaru
cp deploy/.env.client.example deploy/clients/klienbaru/.env
```
Isi nilainya dengan secret unik (jangan pernah dipakai ulang antar klien):
```bash
openssl rand -hex 32   # pakai 1x untuk JWT_SECRET, 1x untuk ENCRYPTION_KEY, 1x untuk DB_PASSWORD
```
Pastikan `CLIENT_PORT` berbeda dari klien lain (mis. `3001`, `3002`, `3003`, dst.).

### Langkah 3 — Nyalakan Stack Klien
```bash
docker compose -f deploy/docker-compose.client.yml --env-file deploy/clients/klienbaru/.env up -d --build
```
Container backend otomatis menjalankan `npx prisma migrate deploy`.

### Langkah 4 — Seed Akun Admin Awal
```bash
docker exec klienbaru_backend npm run prisma:seed
```
> Segera login ke `https://klienbaru.com/login` lalu **ganti password default** di menu **Profil** atau **Pengaturan → Akun Admin & Kasir**!

### Langkah 5 — Pasang Reverse Proxy & Auto SSL (Contoh Caddyfile)
```caddyfile
klienbaru.com {
    reverse_proxy 127.0.0.1:3001
}
```
Reload Caddy (`sudo systemctl reload caddy`). HTTPS otomatis aktif dan cookie `COOKIE_SECURE=true` langsung bekerja aman.

### Langkah 6 — Setup Midtrans / Xendit Klien
1. Login sebagai Admin di `https://klienbaru.com/login`.
2. Buka **Pengaturan & Pembayaran** (`/settings`).
3. Pilih provider **Midtrans** atau **Xendit**, masukkan API Key milik UMKM klien (tersimpan **terenkripsi AES-256-GCM** di DB klien).
4. Salin Webhook URL (`https://klienbaru.com/api/v1/payments/webhook` atau `/webhook/xendit`) ke dashboard Midtrans/Xendit klien.
5. Klik **Uji Konfigurasi** untuk memastikan status siap.

---

## 3. Alur Maintenance & Update Fitur ke Semua Klien

Saat ada update keamanan atau fitur baru di Core Repo:
```bash
git pull origin main
docker compose -f deploy/docker-compose.client.yml --env-file deploy/clients/klienbaru/.env up -d --build
```
- Volume `postgres_data` dan `uploads_data` **tidak terhapus** saat rebuild.
- `prisma migrate deploy` otomatis menerapkan migrasi schema terbaru.

---

## 4. Backup Harian & Monitoring Uptime

- Jadwalkan backup otomatis tiap malam via `crontab -e`:
  ```cron
  30 2 * * * /path/to/repo/deploy/backup-client.sh klienbaru /var/backups/umkm >> /var/log/umkm-backup.log 2>&1
  ```
- Pantau kesehatan **server + database** tiap klien menggunakan Uptime Kuma / BetterStack ke:
  `https://klienbaru.com/api/v1/health`
  (Endpoint mengembalikan `200` bila API & PostgreSQL sehat, dan `503` bila database terputus.)

---

## 5. Gambaran Paket Biaya Bisnis (Referensi)

| Komponen | Cakupan | Pola Biaya |
| --- | --- | --- |
| **Setup & Implementasi Awal** | Domain, server/DB terisolasi, setup SSL, pengisian awal CMS & resep BOM, integrasi Midtrans/Xendit, training singkat. | One-time |
| **Maintenance & Hosting** | Sewa VPS & DB terkelola, SSL otomatis, backup harian DB + foto, update bug/keamanan Core, monitoring uptime, support WA. | Bulanan / Tahunan |
| **Custom Request** | Desain section khusus / integrasi ekstra di luar fitur Core. | Per proyek |
