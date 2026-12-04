-- AlterTable
ALTER TABLE "landing_contents" ADD COLUMN     "about_section" JSONB,
ADD COLUMN     "footer_desc" TEXT NOT NULL DEFAULT 'Sate ayam khas Ponorogo dengan daging empuk pilihan, diolah dengan rempah-rempah khusus sehingga mempunyai cita rasa khas dan autentik.',
ADD COLUMN     "footer_hours_evening_label" TEXT NOT NULL DEFAULT 'Malam',
ADD COLUMN     "footer_hours_evening_time" TEXT NOT NULL DEFAULT '17.00 - 22.00',
ADD COLUMN     "footer_hours_morning_label" TEXT NOT NULL DEFAULT 'Pagi',
ADD COLUMN     "footer_hours_morning_time" TEXT NOT NULL DEFAULT '08.00 - 17.00',
ADD COLUMN     "hero_highlights" JSONB,
ADD COLUMN     "hero_primary_cta_label" TEXT NOT NULL DEFAULT 'Pesan Sekarang via WA',
ADD COLUMN     "hero_secondary_cta_label" TEXT NOT NULL DEFAULT 'Lihat Pilihan Menu',
ADD COLUMN     "hero_title_highlight" TEXT NOT NULL DEFAULT 'Mas Yudi',
ADD COLUMN     "locations_section" JSONB,
ADD COLUMN     "menu_showcase_section" JSONB,
ADD COLUMN     "store_name" TEXT NOT NULL DEFAULT 'Sate Ayam Ponorogo Mas Yudi',
ADD COLUMN     "whatsapp_default_message" TEXT NOT NULL DEFAULT 'Halo Mas Yudi, saya mau pesan Sate Ayam Ponorogo dari website.',
ADD COLUMN     "whatsapp_display" TEXT NOT NULL DEFAULT '+62 858-5012-5627',
ADD COLUMN     "whatsapp_reservation_message" TEXT NOT NULL DEFAULT 'Halo Mas Yudi, saya mau reservasi tempat makan sate di Pacet bersama rombongan.',
ADD COLUMN     "why_us_section" JSONB,
ALTER COLUMN "hero_title" SET DEFAULT 'Sate Ayam Ponorogo';

-- CreateTable
CREATE TABLE "website_articles" (
    "id" SERIAL NOT NULL,
    "store_id" TEXT NOT NULL DEFAULT 'sate-mas-yudi',
    "slug" TEXT NOT NULL,
    "judul" TEXT NOT NULL,
    "kategori" TEXT NOT NULL DEFAULT 'Cerita & Berita',
    "ringkasan" TEXT NOT NULL,
    "konten" TEXT NOT NULL,
    "gambar_url" TEXT,
    "is_published" BOOLEAN NOT NULL DEFAULT true,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "website_articles_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "website_articles_slug_key" ON "website_articles"("slug");

-- CreateIndex
CREATE INDEX "website_articles_store_id_is_published_idx" ON "website_articles"("store_id", "is_published");
