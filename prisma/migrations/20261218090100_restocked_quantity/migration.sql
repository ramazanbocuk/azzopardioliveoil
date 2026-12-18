-- Units a refund put back into stock, so a second refund of the same order
-- cannot put them back again (security assessment 2026-12, H-05).
ALTER TABLE "OrderItem" ADD COLUMN "restockedQuantity" INTEGER NOT NULL DEFAULT 0;

-- Orders already refunded with "put back into stock" returned every unit that
-- had left stock at the time; count those as already returned.
UPDATE "OrderItem" i SET "restockedQuantity" = GREATEST(0, i."quantity" - i."cancelledQuantity")
WHERE i."variantId" IS NOT NULL AND EXISTS (
  SELECT 1 FROM "InventoryMovement" m WHERE m."orderId" = i."orderId" AND m."variantId" = i."variantId" AND m."reason" = 'RETURN'
);
