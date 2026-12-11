-- AlterTable
ALTER TABLE "website_settings" ADD COLUMN IF NOT EXISTS "socialLinks" JSONB NOT NULL DEFAULT '[]';
