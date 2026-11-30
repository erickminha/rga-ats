-- CreateEnum
CREATE TYPE "CommercialStage" AS ENUM ('PROSPECTING', 'NEGOTIATION', 'SENT', 'REVIEW', 'ACCEPTED', 'REFUSED');

-- CreateEnum
CREATE TYPE "CommercialProposalStatus" AS ENUM ('DRAFT', 'SENT', 'REVIEW', 'ACCEPTED', 'REFUSED');

-- CreateEnum
CREATE TYPE "CommercialFeeKind" AS ENUM ('PERCENT', 'FIXED');

-- CreateEnum
CREATE TYPE "CommercialMovementKind" AS ENUM ('PAYMENT', 'DISCOUNT', 'CANCELLATION');

-- CreateEnum
CREATE TYPE "CommercialContactKind" AS ENUM ('EMAIL', 'WHATSAPP', 'NEGOTIATION', 'PROPOSAL_EMAIL');

-- CreateEnum
CREATE TYPE "CommercialContactStatus" AS ENUM ('PENDING', 'SUBMITTED', 'FAILED', 'OPENED', 'NOTED');

-- CreateEnum
CREATE TYPE "CommercialInvoiceStatus" AS ENUM ('ISSUED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Task" ADD COLUMN     "commercialDealId" TEXT;

-- CreateTable
CREATE TABLE "CommercialGrant" (
    "userId" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "commercial" BOOLEAN NOT NULL DEFAULT false,
    "finance" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "CommercialGrant_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "CommercialCounter" (
    "orgId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "value" INTEGER NOT NULL,

    CONSTRAINT "CommercialCounter_pkey" PRIMARY KEY ("orgId","kind")
);

-- CreateTable
CREATE TABLE "CommercialDeal" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "contactId" TEXT,
    "ownerId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "stage" "CommercialStage" NOT NULL DEFAULT 'PROSPECTING',
    "expectedCloseAt" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommercialDeal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialPricingRule" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "feeKind" "CommercialFeeKind" NOT NULL,
    "fee" DECIMAL(16,2) NOT NULL,
    "minimum" DECIMAL(16,2) NOT NULL,
    "discount" DECIMAL(16,2) NOT NULL,
    "cancelRate" DECIMAL(5,2) NOT NULL,
    "interviewCancelRate" DECIMAL(5,2) NOT NULL,
    "warrantyDays" INTEGER NOT NULL,
    "terms" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CommercialPricingRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialPlan" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "monthlyFee" DECIMAL(16,2) NOT NULL,
    "vacancyLimit" INTEGER NOT NULL,
    "excessFee" DECIMAL(16,2) NOT NULL,
    "carryover" BOOLEAN NOT NULL,
    "autoRenew" BOOLEAN NOT NULL,
    "terms" TEXT NOT NULL,
    "startsAt" DATE NOT NULL,
    "endsAt" DATE,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CommercialPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialProposal" (
    "id" TEXT NOT NULL,
    "dealId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "CommercialProposalStatus" NOT NULL DEFAULT 'DRAFT',
    "companyName" TEXT NOT NULL,
    "cnpj" TEXT,
    "clientContact" TEXT NOT NULL,
    "clientEmail" TEXT,
    "roleTitle" TEXT NOT NULL,
    "vacancyCount" INTEGER NOT NULL,
    "salary" DECIMAL(16,2) NOT NULL,
    "feeKind" "CommercialFeeKind" NOT NULL,
    "fee" DECIMAL(16,2) NOT NULL,
    "minimum" DECIMAL(16,2) NOT NULL,
    "discount" DECIMAL(16,2) NOT NULL,
    "total" DECIMAL(16,2) NOT NULL,
    "presentationDays" INTEGER NOT NULL,
    "finalistCount" INTEGER NOT NULL,
    "warrantyDays" INTEGER NOT NULL,
    "cancelRate" DECIMAL(5,2) NOT NULL,
    "interviewCancelRate" DECIMAL(5,2) NOT NULL,
    "paymentTerms" TEXT NOT NULL,
    "validUntil" DATE NOT NULL,
    "notes" TEXT NOT NULL,
    "planTerms" JSONB,
    "acceptedAt" TIMESTAMP(3),
    "acceptedBy" TEXT,
    "acceptanceEvidence" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommercialProposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialContract" (
    "id" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "subject" TEXT NOT NULL,
    "startsAt" DATE NOT NULL,
    "endsAt" DATE NOT NULL,
    "originalEndsAt" DATE NOT NULL,
    "total" DECIMAL(16,2) NOT NULL,
    "paymentTerms" TEXT NOT NULL,
    "installments" INTEGER NOT NULL,
    "firstDueAt" DATE NOT NULL,
    "warrantyDays" INTEGER NOT NULL,
    "warrantyReplacementFee" DECIMAL(16,2) NOT NULL,
    "expiredReplacementFee" DECIMAL(16,2) NOT NULL,
    "cancelRate" DECIMAL(5,2) NOT NULL,
    "interviewCancelRate" DECIMAL(5,2) NOT NULL,
    "cancellationTerms" TEXT NOT NULL,
    "responsibilities" TEXT NOT NULL,
    "acceptedAt" DATE NOT NULL,
    "acceptedBy" TEXT NOT NULL,
    "acceptanceEvidence" TEXT NOT NULL,
    "planTerms" JSONB,
    "documentId" TEXT,
    "cancelledAt" DATE,
    "cancellationReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialContract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialPlanPeriod" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "startsAt" DATE NOT NULL,
    "endsAt" DATE NOT NULL,
    "allowance" INTEGER NOT NULL,
    "used" INTEGER NOT NULL DEFAULT 0,
    "excess" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CommercialPlanPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialContractJob" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "postingId" TEXT NOT NULL,
    "periodId" TEXT,
    "units" INTEGER NOT NULL,
    "isReplacement" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialContractJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialReceivable" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "postingId" TEXT,
    "source" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "dueAt" DATE NOT NULL,
    "amount" DECIMAL(16,2) NOT NULL,
    "balance" DECIMAL(16,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialReceivable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialMovement" (
    "id" TEXT NOT NULL,
    "receivableId" TEXT NOT NULL,
    "kind" "CommercialMovementKind" NOT NULL,
    "amount" DECIMAL(16,2) NOT NULL,
    "occurredAt" DATE NOT NULL,
    "note" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,

    CONSTRAINT "CommercialMovement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialContactAttempt" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "receivableId" TEXT,
    "proposalId" TEXT,
    "requestId" TEXT NOT NULL,
    "kind" "CommercialContactKind" NOT NULL,
    "status" "CommercialContactStatus" NOT NULL,
    "destination" TEXT,
    "message" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "providerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialContactAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialInvoice" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "issuedAt" DATE NOT NULL,
    "amount" DECIMAL(16,2) NOT NULL,
    "status" "CommercialInvoiceStatus" NOT NULL DEFAULT 'ISSUED',
    "documentId" TEXT NOT NULL,

    CONSTRAINT "CommercialInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialExpense" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "companyId" TEXT,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(16,2) NOT NULL,
    "occurredAt" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialExpense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialTaxRate" (
    "orgId" TEXT NOT NULL,
    "startsAt" DATE NOT NULL,
    "rate" DECIMAL(5,2) NOT NULL,

    CONSTRAINT "CommercialTaxRate_pkey" PRIMARY KEY ("orgId","startsAt")
);

-- CreateTable
CREATE TABLE "CommercialWarranty" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "startsAt" DATE NOT NULL,
    "endsAt" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialWarranty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialReplacement" (
    "id" TEXT NOT NULL,
    "warrantyId" TEXT NOT NULL,
    "postingId" TEXT,
    "reason" TEXT NOT NULL,
    "requestedAt" DATE NOT NULL,
    "charge" DECIMAL(16,2) NOT NULL,
    "chargeReason" TEXT NOT NULL,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialReplacement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CommercialGrant_orgId_idx" ON "CommercialGrant"("orgId");

-- CreateIndex
CREATE INDEX "CommercialDeal_orgId_stage_updatedAt_idx" ON "CommercialDeal"("orgId", "stage", "updatedAt");

-- CreateIndex
CREATE INDEX "CommercialDeal_companyId_idx" ON "CommercialDeal"("companyId");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialPricingRule_orgId_name_key" ON "CommercialPricingRule"("orgId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialPlan_orgId_name_key" ON "CommercialPlan"("orgId", "name");

-- CreateIndex
CREATE INDEX "CommercialProposal_dealId_status_idx" ON "CommercialProposal"("dealId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialProposal_dealId_number_version_key" ON "CommercialProposal"("dealId", "number", "version");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialContract_proposalId_key" ON "CommercialContract"("proposalId");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialContract_documentId_key" ON "CommercialContract"("documentId");

-- CreateIndex
CREATE INDEX "CommercialContract_orgId_startsAt_idx" ON "CommercialContract"("orgId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialContract_orgId_number_key" ON "CommercialContract"("orgId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialPlanPeriod_contractId_startsAt_key" ON "CommercialPlanPeriod"("contractId", "startsAt");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialContractJob_postingId_key" ON "CommercialContractJob"("postingId");

-- CreateIndex
CREATE INDEX "CommercialContractJob_contractId_idx" ON "CommercialContractJob"("contractId");

-- CreateIndex
CREATE INDEX "CommercialReceivable_contractId_dueAt_idx" ON "CommercialReceivable"("contractId", "dueAt");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialReceivable_contractId_source_key" ON "CommercialReceivable"("contractId", "source");

-- CreateIndex
CREATE INDEX "CommercialMovement_occurredAt_kind_idx" ON "CommercialMovement"("occurredAt", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialMovement_receivableId_requestId_key" ON "CommercialMovement"("receivableId", "requestId");

-- CreateIndex
CREATE INDEX "CommercialContactAttempt_receivableId_createdAt_idx" ON "CommercialContactAttempt"("receivableId", "createdAt");

-- CreateIndex
CREATE INDEX "CommercialContactAttempt_orgId_proposalId_idx" ON "CommercialContactAttempt"("orgId", "proposalId");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialContactAttempt_orgId_requestId_key" ON "CommercialContactAttempt"("orgId", "requestId");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialInvoice_documentId_key" ON "CommercialInvoice"("documentId");

-- CreateIndex
CREATE INDEX "CommercialInvoice_issuedAt_status_idx" ON "CommercialInvoice"("issuedAt", "status");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialInvoice_contractId_number_key" ON "CommercialInvoice"("contractId", "number");

-- CreateIndex
CREATE INDEX "CommercialExpense_orgId_occurredAt_idx" ON "CommercialExpense"("orgId", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialWarranty_opportunityId_key" ON "CommercialWarranty"("opportunityId");

-- CreateIndex
CREATE INDEX "CommercialWarranty_contractId_endsAt_idx" ON "CommercialWarranty"("contractId", "endsAt");

-- CreateIndex
CREATE INDEX "CommercialReplacement_warrantyId_requestedAt_idx" ON "CommercialReplacement"("warrantyId", "requestedAt");

-- CreateIndex
CREATE INDEX "Task_commercialDealId_idx" ON "Task"("commercialDealId");

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_commercialDealId_fkey" FOREIGN KEY ("commercialDealId") REFERENCES "CommercialDeal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialGrant" ADD CONSTRAINT "CommercialGrant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialGrant" ADD CONSTRAINT "CommercialGrant_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialCounter" ADD CONSTRAINT "CommercialCounter_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialDeal" ADD CONSTRAINT "CommercialDeal_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialDeal" ADD CONSTRAINT "CommercialDeal_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialDeal" ADD CONSTRAINT "CommercialDeal_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "ClientCompanyContact"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialDeal" ADD CONSTRAINT "CommercialDeal_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialPricingRule" ADD CONSTRAINT "CommercialPricingRule_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialPlan" ADD CONSTRAINT "CommercialPlan_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialProposal" ADD CONSTRAINT "CommercialProposal_dealId_fkey" FOREIGN KEY ("dealId") REFERENCES "CommercialDeal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContract" ADD CONSTRAINT "CommercialContract_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "CommercialProposal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContract" ADD CONSTRAINT "CommercialContract_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "StoredFile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialPlanPeriod" ADD CONSTRAINT "CommercialPlanPeriod_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "CommercialContract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContractJob" ADD CONSTRAINT "CommercialContractJob_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "CommercialContract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContractJob" ADD CONSTRAINT "CommercialContractJob_postingId_fkey" FOREIGN KEY ("postingId") REFERENCES "Posting"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContractJob" ADD CONSTRAINT "CommercialContractJob_periodId_fkey" FOREIGN KEY ("periodId") REFERENCES "CommercialPlanPeriod"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialReceivable" ADD CONSTRAINT "CommercialReceivable_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "CommercialContract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialReceivable" ADD CONSTRAINT "CommercialReceivable_postingId_fkey" FOREIGN KEY ("postingId") REFERENCES "Posting"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialMovement" ADD CONSTRAINT "CommercialMovement_receivableId_fkey" FOREIGN KEY ("receivableId") REFERENCES "CommercialReceivable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContactAttempt" ADD CONSTRAINT "CommercialContactAttempt_receivableId_fkey" FOREIGN KEY ("receivableId") REFERENCES "CommercialReceivable"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialInvoice" ADD CONSTRAINT "CommercialInvoice_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "CommercialContract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialInvoice" ADD CONSTRAINT "CommercialInvoice_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "StoredFile"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialExpense" ADD CONSTRAINT "CommercialExpense_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialTaxRate" ADD CONSTRAINT "CommercialTaxRate_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialWarranty" ADD CONSTRAINT "CommercialWarranty_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "CommercialContract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialWarranty" ADD CONSTRAINT "CommercialWarranty_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialReplacement" ADD CONSTRAINT "CommercialReplacement_warrantyId_fkey" FOREIGN KEY ("warrantyId") REFERENCES "CommercialWarranty"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialReplacement" ADD CONSTRAINT "CommercialReplacement_postingId_fkey" FOREIGN KEY ("postingId") REFERENCES "Posting"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- One accepted offer per deal, and no negative or overdrawn receivables.
CREATE UNIQUE INDEX "CommercialProposal_accepted_deal_key"
ON "CommercialProposal" ("dealId") WHERE "status" = 'ACCEPTED';

ALTER TABLE "CommercialReceivable"
ADD CONSTRAINT "CommercialReceivable_balance_check" CHECK ("amount" > 0 AND "balance" >= 0 AND "balance" <= "amount");

ALTER TABLE "CommercialMovement"
ADD CONSTRAINT "CommercialMovement_amount_check" CHECK ("amount" > 0);

ALTER TABLE "Task"
ADD CONSTRAINT "Task_exclusive_commercial_link_check" CHECK ("commercialDealId" IS NULL OR "opportunityId" IS NULL);
