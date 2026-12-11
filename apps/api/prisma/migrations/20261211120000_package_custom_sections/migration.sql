-- AlterTable
ALTER TABLE "packages" ADD COLUMN "packageSections" JSONB NOT NULL DEFAULT '[]';
