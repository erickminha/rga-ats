-- AlterTable
ALTER TABLE "ClientCompany" ADD COLUMN     "feeBasisPoints" INTEGER,
ADD COLUMN     "flatFeeCents" INTEGER,
ADD COLUMN     "guaranteeDays" INTEGER;

-- AlterTable
ALTER TABLE "Posting" ADD COLUMN     "replacementForId" TEXT;

-- AlterTable
ALTER TABLE "StoredFile" ADD COLUMN     "admissionId" TEXT,
ADD COLUMN     "documentKind" TEXT;

-- CreateTable
CREATE TABLE "Admission" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "postingId" TEXT,
    "clientId" TEXT,
    "admittedAt" TIMESTAMP(3) NOT NULL,
    "guaranteeUntil" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "salaryCents" INTEGER,
    "feeBasisPoints" INTEGER,
    "flatFeeCents" INTEGER,
    "receivableCents" INTEGER,
    "receivableStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "tokenHash" TEXT,
    "expiresAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "Admission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Admission_orgId_cancelledAt_guaranteeUntil_idx" ON "Admission"("orgId", "cancelledAt", "guaranteeUntil");

-- CreateIndex
CREATE INDEX "Admission_orgId_opportunityId_idx" ON "Admission"("orgId", "opportunityId");

-- CreateIndex
CREATE UNIQUE INDEX "Posting_replacementForId_key" ON "Posting"("replacementForId");

-- CreateIndex
CREATE UNIQUE INDEX "StoredFile_admissionId_documentKind_key" ON "StoredFile"("admissionId", "documentKind");

-- AddForeignKey
ALTER TABLE "Posting" ADD CONSTRAINT "Posting_replacementForId_fkey" FOREIGN KEY ("replacementForId") REFERENCES "Admission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoredFile" ADD CONSTRAINT "StoredFile_admissionId_fkey" FOREIGN KEY ("admissionId") REFERENCES "Admission"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Admission" ADD CONSTRAINT "Admission_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "Posting" ADD COLUMN "feeExempt" BOOLEAN NOT NULL DEFAULT false;
CREATE UNIQUE INDEX "Admission_active_key" ON "Admission"("orgId","opportunityId") WHERE "cancelledAt" IS NULL;
