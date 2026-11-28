-- CreateEnum
CREATE TYPE "CommercialBilling" AS ENUM ('PER_VACANCY', 'MONTHLY');

-- CreateEnum
CREATE TYPE "CommercialProposalStatus" AS ENUM ('DRAFT', 'ISSUED', 'ACCEPTED', 'CANCELLED');

-- CreateTable
CREATE TABLE "CommercialPlan" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "billing" "CommercialBilling" NOT NULL,
    "fixedCents" INTEGER NOT NULL,
    "rateBps" INTEGER NOT NULL,
    "minimumCents" INTEGER NOT NULL,
    "deliveryDays" INTEGER NOT NULL,
    "guaranteeDays" INTEGER NOT NULL,
    "conditions" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CommercialPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialProposal" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "status" "CommercialProposalStatus" NOT NULL DEFAULT 'DRAFT',
    "terms" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "validUntil" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommercialProposal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialProposalVersion" (
    "proposalId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "snapshot" JSONB NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "issuedById" TEXT NOT NULL,

    CONSTRAINT "CommercialProposalVersion_pkey" PRIMARY KEY ("proposalId","version")
);

-- CreateTable
CREATE TABLE "CommercialContract" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "proposalVersion" INTEGER NOT NULL,
    "postingId" TEXT,
    "number" TEXT NOT NULL,
    "signedOn" DATE NOT NULL,
    "approvalReference" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialContract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialReceivable" (
    "id" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "ordinal" INTEGER NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "dueOn" DATE NOT NULL,
    "paidCents" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CommercialReceivable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialPayment" (
    "id" TEXT NOT NULL,
    "receivableId" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "paidOn" DATE NOT NULL,
    "reference" TEXT NOT NULL,
    "recordedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialInvoice" (
    "id" TEXT NOT NULL,
    "receivableId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "issuedOn" DATE NOT NULL,
    "recordedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialInvoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CommercialCharge" (
    "id" TEXT NOT NULL,
    "receivableId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "notes" TEXT NOT NULL,
    "recordedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommercialCharge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CommercialPlan_orgId_name_key" ON "CommercialPlan"("orgId", "name");

-- CreateIndex
CREATE INDEX "CommercialProposal_orgId_status_updatedAt_idx" ON "CommercialProposal"("orgId", "status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialProposal_orgId_number_key" ON "CommercialProposal"("orgId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialContract_proposalId_key" ON "CommercialContract"("proposalId");

-- CreateIndex
CREATE INDEX "CommercialContract_orgId_clientId_idx" ON "CommercialContract"("orgId", "clientId");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialContract_orgId_number_key" ON "CommercialContract"("orgId", "number");

-- CreateIndex
CREATE INDEX "CommercialReceivable_dueOn_idx" ON "CommercialReceivable"("dueOn");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialReceivable_contractId_ordinal_key" ON "CommercialReceivable"("contractId", "ordinal");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialPayment_receivableId_reference_key" ON "CommercialPayment"("receivableId", "reference");

-- CreateIndex
CREATE UNIQUE INDEX "CommercialInvoice_receivableId_number_key" ON "CommercialInvoice"("receivableId", "number");

-- CreateIndex
CREATE INDEX "CommercialCharge_receivableId_createdAt_idx" ON "CommercialCharge"("receivableId", "createdAt");

-- AddForeignKey
ALTER TABLE "CommercialPlan" ADD CONSTRAINT "CommercialPlan_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialProposal" ADD CONSTRAINT "CommercialProposal_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialProposal" ADD CONSTRAINT "CommercialProposal_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialProposalVersion" ADD CONSTRAINT "CommercialProposalVersion_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "CommercialProposal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContract" ADD CONSTRAINT "CommercialContract_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContract" ADD CONSTRAINT "CommercialContract_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "ClientCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContract" ADD CONSTRAINT "CommercialContract_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "CommercialProposal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialContract" ADD CONSTRAINT "CommercialContract_postingId_fkey" FOREIGN KEY ("postingId") REFERENCES "Posting"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialReceivable" ADD CONSTRAINT "CommercialReceivable_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "CommercialContract"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialPayment" ADD CONSTRAINT "CommercialPayment_receivableId_fkey" FOREIGN KEY ("receivableId") REFERENCES "CommercialReceivable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialInvoice" ADD CONSTRAINT "CommercialInvoice_receivableId_fkey" FOREIGN KEY ("receivableId") REFERENCES "CommercialReceivable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CommercialCharge" ADD CONSTRAINT "CommercialCharge_receivableId_fkey" FOREIGN KEY ("receivableId") REFERENCES "CommercialReceivable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

