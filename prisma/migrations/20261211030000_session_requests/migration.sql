ALTER TABLE "Profile" ADD COLUMN "buyMeACoffeeUrl" TEXT;
UPDATE "Profile" SET "buyMeACoffeeUrl" = 'https://buymeacoffee.com/gurveer88' WHERE "buyMeACoffeeUrl" IS NULL;

CREATE TYPE "SessionRequestStatus" AS ENUM ('NEW', 'REVIEWED');

CREATE TABLE "SessionRequest" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "availability" TEXT NOT NULL,
    "note" TEXT NOT NULL DEFAULT '',
    "status" "SessionRequestStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SessionRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SessionRequest_status_createdAt_idx" ON "SessionRequest"("status", "createdAt");
