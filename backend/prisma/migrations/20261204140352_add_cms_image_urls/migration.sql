-- AlterTable
ALTER TABLE "landing_contents" ADD COLUMN     "hero_image_url" TEXT NOT NULL DEFAULT '/main-bg.jpg',
ADD COLUMN     "logo_url" TEXT NOT NULL DEFAULT '/logo.png';
