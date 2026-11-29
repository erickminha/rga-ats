-- CreateEnum
CREATE TYPE "PerformanceInviteRole" AS ENUM ('MANAGER', 'SELF');

-- CreateTable
CREATE TABLE "AdmissionRecord" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "startedOn" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdmissionRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdmissionDocument" (
    "id" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "fileId" TEXT,
    "receivedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),

    CONSTRAINT "AdmissionDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PerformanceTemplate" (
    "id" TEXT NOT NULL,
    "orgId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "questions" TEXT[],
    "offsets" INTEGER[],

    CONSTRAINT "PerformanceTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PerformanceReview" (
    "id" TEXT NOT NULL,
    "admissionId" TEXT NOT NULL,
    "cycleDays" INTEGER NOT NULL,
    "dueOn" DATE NOT NULL,
    "templateName" TEXT NOT NULL,
    "questions" TEXT[],
    "managerAnswers" TEXT[],
    "managerAt" TIMESTAMP(3),
    "managerBy" TEXT,
    "selfAnswers" TEXT[],
    "selfAt" TIMESTAMP(3),
    "selfBy" TEXT,

    CONSTRAINT "PerformanceReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PerformanceInvite" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "role" "PerformanceInviteRole" NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3),

    CONSTRAINT "PerformanceInvite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdmissionRecord_opportunityId_key" ON "AdmissionRecord"("opportunityId");

-- CreateIndex
CREATE INDEX "AdmissionRecord_orgId_startedOn_idx" ON "AdmissionRecord"("orgId", "startedOn");

-- CreateIndex
CREATE UNIQUE INDEX "AdmissionDocument_fileId_key" ON "AdmissionDocument"("fileId");

-- CreateIndex
CREATE UNIQUE INDEX "AdmissionDocument_admissionId_label_key" ON "AdmissionDocument"("admissionId", "label");

-- CreateIndex
CREATE UNIQUE INDEX "PerformanceTemplate_orgId_name_key" ON "PerformanceTemplate"("orgId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "PerformanceReview_admissionId_cycleDays_key" ON "PerformanceReview"("admissionId", "cycleDays");

-- CreateIndex
CREATE UNIQUE INDEX "PerformanceInvite_tokenHash_key" ON "PerformanceInvite"("tokenHash");

-- CreateIndex
CREATE INDEX "PerformanceInvite_reviewId_role_expiresAt_idx" ON "PerformanceInvite"("reviewId", "role", "expiresAt");

-- AddForeignKey
ALTER TABLE "AdmissionRecord" ADD CONSTRAINT "AdmissionRecord_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdmissionRecord" ADD CONSTRAINT "AdmissionRecord_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "Opportunity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdmissionDocument" ADD CONSTRAINT "AdmissionDocument_admissionId_fkey" FOREIGN KEY ("admissionId") REFERENCES "AdmissionRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdmissionDocument" ADD CONSTRAINT "AdmissionDocument_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "StoredFile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceTemplate" ADD CONSTRAINT "PerformanceTemplate_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceReview" ADD CONSTRAINT "PerformanceReview_admissionId_fkey" FOREIGN KEY ("admissionId") REFERENCES "AdmissionRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceInvite" ADD CONSTRAINT "PerformanceInvite_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "PerformanceReview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

