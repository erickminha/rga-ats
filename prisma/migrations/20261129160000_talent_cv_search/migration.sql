-- The ATS stores the unmodified OCR. Search indexes only derive its lexemes.
CREATE INDEX "TalentCvText_search_fts_idx" ON "TalentCvText" USING GIN
  (to_tsvector('simple'::regconfig, public.rga_fold(text)));

CREATE INDEX "TalentCvText_search_trgm_idx" ON "TalentCvText" USING GIN
  (public.rga_fold(text) gin_trgm_ops);
