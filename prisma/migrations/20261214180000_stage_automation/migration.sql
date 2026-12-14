ALTER TABLE "Opportunity" ADD COLUMN "finalistClientId" TEXT;
ALTER TABLE "NativeDisc" ADD COLUMN "reminderDueAt" TIMESTAMP(3);
CREATE INDEX "NativeDisc_reminderDueAt_idx" ON "NativeDisc"("reminderDueAt");
