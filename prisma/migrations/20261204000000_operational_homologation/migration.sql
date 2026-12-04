ALTER TABLE "Organization" ADD COLUMN "adTemplate" TEXT, ADD COLUMN "adBackgroundFileId" TEXT REFERENCES "StoredFile"(id) ON DELETE SET NULL;
ALTER TABLE "Posting" ADD COLUMN "fixedSalaryCents" INTEGER CHECK ("fixedSalaryCents" >= 0);

-- Imported sheets may contain local dates, ISO timestamps, or Excel serial days.
CREATE FUNCTION public.rga_source_timestamp(value text) RETURNS timestamp
LANGUAGE plpgsql STABLE STRICT PARALLEL SAFE AS $$
DECLARE
  parts text[];
BEGIN
  parts := regexp_match(trim(value), '^(\d{1,2})/(\d{1,2})/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$');
  IF parts IS NOT NULL THEN
    RETURN make_timestamp(parts[3]::int, parts[2]::int, parts[1]::int,
      coalesce(parts[4]::int,0), coalesce(parts[5]::int,0), coalesce(parts[6]::int,0)) + interval '3 hours';
  ELSIF value ~ '^\d{4}-\d\d-\d\d$' THEN
    RETURN value::date + interval '3 hours';
  ELSIF value ~ '^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)$' THEN
    RETURN value::timestamptz AT TIME ZONE 'UTC';
  ELSIF value ~ '^\d{5}(\.\d+)?$' THEN
    RETURN timestamp '1899-12-30 03:00' + value::double precision * interval '1 day';
  END IF;
  RETURN NULL;
EXCEPTION WHEN data_exception THEN RETURN NULL;
END;
$$;
