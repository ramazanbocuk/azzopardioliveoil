-- A laboratory report or certificate is published only as a separate, redacted
-- copy (security assessment 2026-12, H-03). The original stays staff-only.
ALTER TABLE "BatchDocument" ADD COLUMN "publicData" BYTEA,
ADD COLUMN "publicBytes" INTEGER,
ADD COLUMN "publicUploadedById" TEXT,
ADD COLUMN "publicUploadedAt" TIMESTAMP(3);

-- Every document verified so far was published as uploaded, unredacted. Withdraw
-- them until a manager uploads a checked customer copy and verifies again.
INSERT INTO "AuditLog" ("id", "actorType", "action", "entity", "entityId", "data", "createdAt")
SELECT 'mig-docpub-' || "id", 'system', 'batch.document.unverify', 'Batch', "batchId", jsonb_build_object('documentId', "id", 'reason', 'Published without a redacted copy'), CURRENT_TIMESTAMP
FROM "BatchDocument" WHERE "verifiedAt" IS NOT NULL;
UPDATE "BatchDocument" SET "verifiedAt" = NULL, "verifiedById" = NULL WHERE "verifiedAt" IS NOT NULL;
