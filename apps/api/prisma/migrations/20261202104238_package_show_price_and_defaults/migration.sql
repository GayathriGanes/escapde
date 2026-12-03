-- DropForeignKey
ALTER TABLE "packages" DROP CONSTRAINT "packages_coverImageId_fkey";

-- AlterTable
ALTER TABLE "packages" ADD COLUMN     "showPrice" BOOLEAN NOT NULL DEFAULT true,
ALTER COLUMN "coverImageId" DROP NOT NULL,
ALTER COLUMN "highlights" SET DEFAULT '[]',
ALTER COLUMN "itinerary" SET DEFAULT '[]',
ALTER COLUMN "accommodation" SET DEFAULT '[]',
ALTER COLUMN "inclusions" SET DEFAULT '[]',
ALTER COLUMN "exclusions" SET DEFAULT '[]',
ALTER COLUMN "importantNotes" SET DEFAULT '[]';

-- AddForeignKey
ALTER TABLE "packages" ADD CONSTRAINT "packages_coverImageId_fkey" FOREIGN KEY ("coverImageId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
