ALTER TABLE "EmailMessage" ADD COLUMN "resendId" TEXT;
CREATE UNIQUE INDEX "EmailMessage_orgId_resendId_key" ON "EmailMessage"("orgId","resendId");
CREATE INDEX "TalentSummary_content_pt" ON "TalentSummary" USING gin (public.rga_vector(content::text));

CREATE TABLE "GoogleMirror" (
  "orgId" TEXT NOT NULL REFERENCES "Organization"(id) ON DELETE CASCADE,
  "key" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "sourceId" TEXT NOT NULL,
  "version" INTEGER,
  "revision" TEXT,
  "sheetRow" INTEGER,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "generation" INTEGER NOT NULL DEFAULT 1,
  "dueAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("orgId","key")
);
CREATE UNIQUE INDEX "GoogleMirror_orgId_sheetRow_key" ON "GoogleMirror"("orgId","sheetRow");
CREATE INDEX "GoogleMirror_orgId_status_dueAt_idx" ON "GoogleMirror"("orgId","status","dueAt");

-- Coalesce pending changes. No personal data or credentials in the queue.
CREATE FUNCTION public.rga_mirror_change() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE tenant text; entity text;
BEGIN
  IF TG_OP = 'DELETE' THEN tenant := OLD."orgId"; entity := OLD.id;
  ELSE tenant := NEW."orgId"; entity := NEW.id; END IF;
  INSERT INTO "GoogleMirror" ("orgId","key","kind","sourceId")
  VALUES (tenant,TG_TABLE_NAME || ':' || entity,TG_TABLE_NAME,entity)
  ON CONFLICT ("orgId","key") DO UPDATE SET
    generation="GoogleMirror".generation + 1, attempts=0,
    status=CASE WHEN "GoogleMirror".status='RUNNING' THEN 'RUNNING' ELSE 'PENDING' END,
    "dueAt"=CASE WHEN "GoogleMirror".status='RUNNING' THEN "GoogleMirror"."dueAt" ELSE CURRENT_TIMESTAMP END;
  RETURN NULL;
END $$;
CREATE TRIGGER rga_contact_mirror AFTER INSERT OR DELETE OR UPDATE OF name,headline,location,"retentionHold","isAnonymized"
  ON "Contact" FOR EACH ROW EXECUTE FUNCTION public.rga_mirror_change();
CREATE TRIGGER rga_opportunity_mirror AFTER INSERT OR DELETE OR UPDATE OF "stageId",status,confidential,"postingId","contactId"
  ON "Opportunity" FOR EACH ROW EXECUTE FUNCTION public.rga_mirror_change();

-- An immutable movement has its own key even when several happen between runs.
CREATE FUNCTION public.rga_mirror_transition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO "GoogleMirror" ("orgId","key","kind","sourceId")
    SELECT o."orgId",'Transition:'||NEW.id,'Transition',NEW.id
    FROM "Opportunity" o JOIN "Stage" s ON s.id=NEW."toStageId" AND s."orgId"=o."orgId"
    WHERE o.id=NEW."opportunityId"
    ON CONFLICT ("orgId","key") DO NOTHING;
  RETURN NULL;
END $$;
CREATE TRIGGER rga_transition_mirror AFTER INSERT ON "StageTransition"
  FOR EACH ROW EXECUTE FUNCTION public.rga_mirror_transition();
