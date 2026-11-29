ALTER TABLE "CommercialWarranty" ADD COLUMN "originalPostingId" TEXT;

UPDATE "CommercialWarranty" AS warranty
SET "originalPostingId" = participation."postingId"
FROM "Opportunity" AS participation
WHERE participation."id" = warranty."opportunityId"
  AND warranty."originalPostingId" IS NULL;

ALTER TABLE "CommercialWarranty" ALTER COLUMN "originalPostingId" SET NOT NULL;

ALTER TABLE "CommercialWarranty" ADD CONSTRAINT "CommercialWarranty_originalPostingId_fkey"
FOREIGN KEY ("originalPostingId") REFERENCES "Posting"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
