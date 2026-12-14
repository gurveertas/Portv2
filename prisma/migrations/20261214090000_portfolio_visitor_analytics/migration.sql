CREATE TABLE "PortfolioVisitor" (
    "visitorId" VARCHAR(36) NOT NULL,
    "source" VARCHAR(120) NOT NULL DEFAULT 'Direct / untagged',
    "lastPath" VARCHAR(2048) NOT NULL DEFAULT '/',
    "referrer" VARCHAR(255),
    "ipAddress" VARCHAR(45),
    "firstSeenAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "visitCount" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "PortfolioVisitor_pkey" PRIMARY KEY ("visitorId")
);

CREATE INDEX "PortfolioVisitor_source_lastSeenAt_idx" ON "PortfolioVisitor"("source", "lastSeenAt");
CREATE INDEX "PortfolioVisitor_lastSeenAt_idx" ON "PortfolioVisitor"("lastSeenAt");
