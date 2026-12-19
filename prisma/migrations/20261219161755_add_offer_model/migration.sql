-- CreateEnum
CREATE TYPE "OfferPosition" AS ENUM ('LEFT', 'RIGHT', 'BOTH');

-- CreateTable
CREATE TABLE "Offer" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subtitle" TEXT,
    "badge" TEXT,
    "discountPercent" INTEGER NOT NULL DEFAULT 0,
    "categorySlug" TEXT,
    "position" "OfferPosition" NOT NULL DEFAULT 'BOTH',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isYearRound" BOOLEAN NOT NULL DEFAULT false,
    "durationHours" INTEGER,
    "startAt" TIMESTAMP(3),
    "endAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Offer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Offer_isActive_position_idx" ON "Offer"("isActive", "position");

-- CreateIndex
CREATE INDEX "Offer_categorySlug_idx" ON "Offer"("categorySlug");
