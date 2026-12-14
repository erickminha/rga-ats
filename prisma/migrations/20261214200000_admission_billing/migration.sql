-- Additive: preserve existing draft, exempt and cancelled admissions.
ALTER TABLE "Admission"
  ADD COLUMN "billedAt" TIMESTAMP(3),
  ADD COLUMN "invoiceNumber" TEXT,
  ADD COLUMN "invoicedAt" TIMESTAMP(3),
  ADD COLUMN "paidAt" TIMESTAMP(3),
  ADD COLUMN "billingNotes" TEXT;

CREATE INDEX "Admission_billing_admitted_idx" ON "Admission"("orgId", "receivableStatus", "admittedAt");
CREATE INDEX "Admission_billing_start_idx" ON "Admission"("orgId", "receivableStatus", "billedAt");
CREATE INDEX "Admission_billing_invoice_idx" ON "Admission"("orgId", "receivableStatus", "invoicedAt");
CREATE INDEX "Admission_billing_paid_idx" ON "Admission"("orgId", "receivableStatus", "paidAt");
