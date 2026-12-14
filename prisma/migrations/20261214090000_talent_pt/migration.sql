CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA public;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA public;

-- Fold before the Portuguese dictionary. Normalize -ar/-ares occupations
-- before stemming, since Snowball treats the two endings differently.
CREATE FUNCTION public.rga_pt(value text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
 SELECT regexp_replace(public.rga_fold(value), '\m([a-z]{3,}ar)es\M', '\1', 'g')
$$;
CREATE FUNCTION public.rga_vector(value text) RETURNS tsvector
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
 SELECT to_tsvector('pg_catalog.portuguese', public.rga_pt(value))
$$;
CREATE FUNCTION public.rga_professional(n text, h text, l text, tags text[], p jsonb) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
 SELECT concat_ws(' ', n,h,l,array_to_string(tags,' '),p->>'state',p->>'education',p->>'skills',
   p->>'experience',p->>'neighborhood',p->>'bairro',p->>'cnh',p->>'driverLicense')
$$;
CREATE INDEX "Contact_professional_pt" ON "Contact" USING gin
 (public.rga_vector(public.rga_professional(name,headline,location,tags,"careerProfile"))) WHERE NOT "isAnonymized";
CREATE INDEX "Contact_resume_pt" ON "Contact" USING gin (public.rga_vector("resumeText"))
 WHERE NOT "isAnonymized" AND "resumeText" IS NOT NULL;
CREATE INDEX "StoredFile_resume_pt" ON "StoredFile" USING gin (public.rga_vector("resumeContent"))
 WHERE "resumeVersion" AND "deletePendingAt" IS NULL AND "resumeContent" IS NOT NULL;
CREATE INDEX "TalentCvText_pt" ON "TalentCvText" USING gin (public.rga_vector(text));

CREATE FUNCTION public.rga_identity(emails text[], phones text[], profile jsonb) RETURNS text[]
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
 SELECT ARRAY(
   SELECT 'e:' || lower(trim(e)) FROM unnest(emails) e WHERE trim(e) <> ''
   UNION
   SELECT 'p:' || digits FROM (
     SELECT regexp_replace(regexp_replace(p, '[^0-9]', '', 'g'), '^55(?=[0-9]{10,11}$)', '') AS digits
     FROM unnest(phones || ARRAY[profile->>'whatsapp']) p
   ) numbers WHERE length(digits) >= 8
   UNION
   SELECT 'c:' || cpf FROM (SELECT regexp_replace(profile->>'cpf', '[^0-9]', '', 'g') AS cpf) ids WHERE length(cpf)=11
   ORDER BY 1)
$$;
CREATE INDEX "Contact_normalized_identity" ON "Contact" USING gin
 (public.rga_identity(emails,phones,"careerProfile")) WHERE NOT "isAnonymized";
