-- Security assessment 2026-12, H-07 and H-24.

-- Budget set aside for assistant replies in progress.
CREATE TABLE "AiBudgetHold" (
    "id" TEXT NOT NULL,
    "micros" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiBudgetHold_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AiBudgetHold_expiresAt_idx" ON "AiBudgetHold"("expiresAt");

-- Whether a help request's email belongs to the order it names.
ALTER TABLE "SupportRequest" ADD COLUMN "orderEmailMatches" BOOLEAN;
