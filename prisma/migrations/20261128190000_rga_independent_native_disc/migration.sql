ALTER TABLE "NativeDisc"
  ALTER COLUMN "opportunityId" DROP NOT NULL,
  ADD COLUMN "independentContactId" TEXT,
  ADD COLUMN "authorization" TEXT,
  ADD COLUMN "validUntil" DATE,
  ADD COLUMN "whatsappConfirmedAt" TIMESTAMP(3),
  ADD CONSTRAINT "NativeDisc_independentContactId_fkey"
    FOREIGN KEY ("independentContactId") REFERENCES "Contact"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "NativeDisc_one_subject_check"
    CHECK (("opportunityId" IS NULL) <> ("independentContactId" IS NULL));

CREATE INDEX "NativeDisc_independentContactId_createdAt_idx" ON "NativeDisc"("independentContactId", "createdAt");
