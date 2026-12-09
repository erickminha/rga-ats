-- Institutional privacy settings; no default or backfill.
ALTER TABLE "Organization" ADD COLUMN "discPilotPrivacy" JSONB;
