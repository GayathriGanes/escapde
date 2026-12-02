-- AlterEnum
ALTER TYPE "DestinationType" ADD VALUE 'european';

-- DropForeignKey
ALTER TABLE "destinations" DROP CONSTRAINT "destinations_heroImageId_fkey";

-- AlterTable
ALTER TABLE "destinations" ADD COLUMN     "addToHomePage" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "homePageOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "homePageVisible" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showBestTime" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "showTags" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "updatedById" TEXT,
ALTER COLUMN "category" SET DEFAULT 'General',
ALTER COLUMN "shortDescription" DROP NOT NULL,
ALTER COLUMN "introduction" DROP NOT NULL,
ALTER COLUMN "heroImageId" DROP NOT NULL,
ALTER COLUMN "highlights" SET DEFAULT '[]',
ALTER COLUMN "attractions" SET DEFAULT '[]',
ALTER COLUMN "travelTips" SET DEFAULT '[]',
ALTER COLUMN "gallery" SET DEFAULT '[]';

-- AlterTable
ALTER TABLE "packages" ALTER COLUMN "destinationId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "website_settings" ADD COLUMN     "homePageDestinationLimit" INTEGER NOT NULL DEFAULT 6;

-- CreateIndex
CREATE INDEX "destinations_status_idx" ON "destinations"("status");

-- CreateIndex
CREATE INDEX "destinations_type_idx" ON "destinations"("type");

-- CreateIndex
CREATE INDEX "destinations_addToHomePage_homePageVisible_homePageOrder_idx" ON "destinations"("addToHomePage", "homePageVisible", "homePageOrder");

-- AddForeignKey
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_heroImageId_fkey" FOREIGN KEY ("heroImageId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "destinations" ADD CONSTRAINT "destinations_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill homepage destination flags and display order from existing featured destinations
UPDATE "destinations"
SET "addToHomePage" = "featured",
    "homePageVisible" = true;

WITH ordered AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "name" ASC) AS rn
  FROM "destinations"
  WHERE "addToHomePage" = true
)
UPDATE "destinations" d
SET "homePageOrder" = ordered.rn
FROM ordered
WHERE d."id" = ordered."id";
