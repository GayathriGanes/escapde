-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "EditorialChannel" AS ENUM ('journal', 'travelogram');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "editorial_posts" (
    "id" TEXT NOT NULL,
    "channel" "EditorialChannel" NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "coverMediaId" TEXT,
    "externalLink" TEXT,
    "contentHtml" TEXT NOT NULL,
    "excerpt" TEXT,
    "seoTitle" TEXT,
    "seoDescription" TEXT,
    "status" "PublishingStatus" NOT NULL DEFAULT 'DRAFT',
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "publishedAt" TIMESTAMP(3),
    "createdById" TEXT,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "editorial_posts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "editorial_posts_channel_slug_key" ON "editorial_posts"("channel", "slug");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "editorial_posts_channel_status_visible_idx" ON "editorial_posts"("channel", "status", "visible");

-- AddForeignKey
ALTER TABLE "editorial_posts" DROP CONSTRAINT IF EXISTS "editorial_posts_coverMediaId_fkey";
ALTER TABLE "editorial_posts" ADD CONSTRAINT "editorial_posts_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "media"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_posts" DROP CONSTRAINT IF EXISTS "editorial_posts_createdById_fkey";
ALTER TABLE "editorial_posts" ADD CONSTRAINT "editorial_posts_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "editorial_posts" DROP CONSTRAINT IF EXISTS "editorial_posts_updatedById_fkey";
ALTER TABLE "editorial_posts" ADD CONSTRAINT "editorial_posts_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
