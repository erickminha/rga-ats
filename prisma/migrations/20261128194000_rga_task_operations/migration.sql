CREATE TYPE "TaskPriority" AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');

ALTER TABLE "Task"
  ADD COLUMN "description" TEXT,
  ADD COLUMN "priority" "TaskPriority" NOT NULL DEFAULT 'NORMAL',
  ADD COLUMN "checklist" JSONB,
  ADD COLUMN "repeatDays" INTEGER,
  ADD COLUMN "reminderDays" INTEGER,
  ADD COLUMN "remindedAt" TIMESTAMP(3),
  ADD COLUMN "cancelledAt" TIMESTAMP(3),
  ADD COLUMN "previousOccurrenceId" TEXT;

CREATE UNIQUE INDEX "Task_previousOccurrenceId_key" ON "Task"("previousOccurrenceId");
CREATE INDEX "Task_remindedAt_dueAt_idx" ON "Task"("remindedAt", "dueAt");


ALTER TABLE "Task" ADD COLUMN "automationRuleId" TEXT;
CREATE UNIQUE INDEX "Task_opportunityId_automationRuleId_key" ON "Task"("opportunityId", "automationRuleId");

CREATE TABLE "TaskAutomationRule" (
  "id" TEXT NOT NULL,
  "orgId" TEXT NOT NULL,
  "stageId" TEXT NOT NULL,
  "assigneeId" TEXT,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "priority" "TaskPriority" NOT NULL DEFAULT 'NORMAL',
  "dueInDays" INTEGER NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT "TaskAutomationRule_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "TaskAutomationRule_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "TaskAutomationRule_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "Stage"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "TaskAutomationRule_orgId_stageId_active_idx" ON "TaskAutomationRule"("orgId", "stageId", "active");
