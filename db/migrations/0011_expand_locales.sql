-- Expand supported catalog locales from 5 (en, fr, es, pt, de) to 10 (adding it, sv, pl, tr, ar).

DO $$
DECLARE
  constraint_name text;
BEGIN
  FOR constraint_name IN
    SELECT c.conname
    FROM pg_constraint AS c
    JOIN pg_type AS t ON t.oid = c.contypid
    JOIN pg_namespace AS n ON n.oid = t.typnamespace
    WHERE n.nspname = 'ck' AND t.typname = 'locale' AND c.contype = 'c'
  LOOP
    EXECUTE format('ALTER DOMAIN ck.locale DROP CONSTRAINT %I', constraint_name);
  END LOOP;
  ALTER DOMAIN ck.locale ADD CONSTRAINT locale_check
    CHECK (VALUE IN ('en', 'fr', 'es', 'pt', 'de', 'it', 'sv', 'pl', 'tr', 'ar'));
END $$;

CREATE OR REPLACE FUNCTION ck.check_catalog_revision() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $$
DECLARE item_kind text;
DECLARE stop jsonb;
DECLARE position numeric;
DECLARE previous_position numeric := -1;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.sealed_at IS NOT NULL THEN
      RAISE EXCEPTION 'Insert an unsealed revision before publication' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.sealed_at IS NOT NULL THEN
    RAISE EXCEPTION 'Sealed revisions are immutable' USING ERRCODE = '23514';
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  IF (NEW.item_id, NEW.rev) IS DISTINCT FROM (OLD.item_id, OLD.rev) THEN
    RAISE EXCEPTION 'Revision identities are immutable' USING ERRCODE = '23514';
  END IF;

  SELECT i.kind INTO item_kind FROM ck.catalog_item AS i WHERE i.item_id = NEW.item_id FOR UPDATE;
  IF NEW.sealed_at IS NULL THEN
    NEW.edit_version := OLD.edit_version + 1;
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW) - 'sealed_at') IS DISTINCT FROM (to_jsonb(OLD) - 'sealed_at') THEN
    RAISE EXCEPTION 'Publication seals the reviewed content without editing it' USING ERRCODE = '23514';
  END IF;
  IF NEW.schema_version <> 1 THEN
    RAISE EXCEPTION 'Unsupported catalog schema version' USING ERRCODE = '23514';
  END IF;
  IF (SELECT count(*) FROM ck.catalog_text WHERE item_id = NEW.item_id AND rev = NEW.rev) <> 10 THEN
    RAISE EXCEPTION 'Publication requires all ten locales' USING ERRCODE = '23514';
  END IF;
  IF item_kind = 'policy' AND (NEW.effective_at IS NULL OR NEW.effective_at > statement_timestamp()
      OR EXISTS (SELECT 1 FROM ck.catalog_text WHERE item_id = NEW.item_id AND rev = NEW.rev
        AND NULLIF(btrim(body), '') IS NULL)) THEN
    RAISE EXCEPTION 'Policy publication requires effective time and all translated bodies' USING ERRCODE = '23514';
  END IF;
  PERFORM 1 FROM ck.tag
    WHERE tag_id IN (SELECT tag_id FROM ck.catalog_revision_tag WHERE item_id = NEW.item_id AND rev = NEW.rev)
    ORDER BY tag_id FOR SHARE;
  IF EXISTS (SELECT 1 FROM ck.catalog_revision_tag AS rt
      WHERE rt.item_id = NEW.item_id AND rt.rev = NEW.rev
      AND (SELECT count(*) FROM ck.tag_text WHERE tag_id = rt.tag_id) <> 10) THEN
    RAISE EXCEPTION 'Published tags require all ten labels' USING ERRCODE = '23514';
  END IF;
  CASE item_kind
    WHEN 'palette' THEN
      IF jsonb_typeof(NEW.payload->'swatches') IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'A palette requires swatches' USING ERRCODE = '23514';
      END IF;
      IF jsonb_array_length(NEW.payload->'swatches') NOT BETWEEN 2 AND 12 THEN
        RAISE EXCEPTION 'A palette requires between two and twelve swatches' USING ERRCODE = '23514';
      END IF;
      IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(NEW.payload->'swatches') AS swatch
        WHERE COALESCE(swatch->>'id', '') !~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$'
          OR NOT ck.valid_catalog_color(swatch->'color')
      ) OR (SELECT count(DISTINCT swatch->>'id') FROM jsonb_array_elements(NEW.payload->'swatches') AS swatch)
        <> jsonb_array_length(NEW.payload->'swatches') THEN
        RAISE EXCEPTION 'Palette swatches need valid colors and unique IDs' USING ERRCODE = '23514';
      END IF;
      IF NEW.payload ? 'roles' THEN
        IF jsonb_typeof(NEW.payload->'roles') <> 'object' OR EXISTS (
          SELECT 1 FROM jsonb_each_text(NEW.payload->'roles') AS role_binding
          WHERE NOT EXISTS (
            SELECT 1 FROM jsonb_array_elements(NEW.payload->'swatches') AS swatch WHERE swatch->>'id' = role_binding.value
          )
        ) THEN
          RAISE EXCEPTION 'Palette roles must reference its swatches' USING ERRCODE = '23514';
        END IF;
      END IF;
    WHEN 'gradient' THEN
      IF jsonb_typeof(NEW.payload->'stops') IS DISTINCT FROM 'array'
          OR COALESCE(NEW.payload->>'type', '') NOT IN ('linear', 'radial', 'conic') THEN
        RAISE EXCEPTION 'A gradient requires a supported type and stops' USING ERRCODE = '23514';
      END IF;
      IF jsonb_array_length(NEW.payload->'stops') NOT BETWEEN 2 AND 12 THEN
        RAISE EXCEPTION 'A gradient requires between two and twelve stops' USING ERRCODE = '23514';
      END IF;
      FOR stop IN SELECT * FROM jsonb_array_elements(NEW.payload->'stops') LOOP
        IF jsonb_typeof(stop->'position') IS DISTINCT FROM 'number' OR NOT ck.valid_catalog_color(stop->'color') THEN
          RAISE EXCEPTION 'Gradient stops require positions and valid colors' USING ERRCODE = '23514';
        END IF;
        position := (stop->>'position')::numeric;
        IF position NOT BETWEEN 0 AND 1 OR position < previous_position THEN
          RAISE EXCEPTION 'Gradient stops must be ordered from zero to one' USING ERRCODE = '23514';
        END IF;
        previous_position := position;
      END LOOP;
    WHEN 'color' THEN
      IF NOT ck.valid_catalog_color(NEW.payload->'color') THEN
        RAISE EXCEPTION 'A color record requires a value' USING ERRCODE = '23514';
      END IF;
    WHEN 'font' THEN
      IF NEW.origin <> 'licensed' OR NEW.source_digest IS NULL
          OR NULLIF(btrim(NEW.payload->>'family'), '') IS NULL THEN
        RAISE EXCEPTION 'A font requires licensing, family, and source checksum' USING ERRCODE = '23514';
      END IF;
    ELSE NULL;
  END CASE;
  RETURN NEW;
END $$;

CREATE OR REPLACE VIEW ck.catalog_translation_coverage AS
  SELECT r.item_id, r.rev, r.edit_version,
    ARRAY(SELECT needed.locale FROM unnest(ARRAY['en','fr','es','pt','de','it','sv','pl','tr','ar']) WITH ORDINALITY AS needed(locale, position)
      WHERE NOT EXISTS (SELECT 1 FROM ck.catalog_text AS t
        WHERE t.item_id = r.item_id AND t.rev = r.rev AND t.locale = needed.locale)
      ORDER BY needed.position) AS missing_locales
  FROM ck.catalog_revision AS r;
