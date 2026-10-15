-- cleanup-duplicate-constraints.sql
-- Removes duplicate unique constraints created by repeated sequelize sync({ alter: true })
-- (the numbered *_key<N> family). Keeps exactly one unique per column group — always the
-- clean base name (e.g. users_email_key) when it exists. Constraints that are targets of
-- foreign keys are SKIPPED (never dropped, never CASCADEd).
--
-- Usage: psql -v ON_ERROR_STOP=1 -d aerospace_erp -f cleanup-duplicate-constraints.sql

DO $$
DECLARE
  r RECORD;
  constraint_count INTEGER;
  base_name TEXT;
  dropped INTEGER := 0;
  skipped INTEGER := 0;
BEGIN
  FOR r IN
    SELECT conrelid, conrelid::regclass AS table_name, conname
    FROM pg_constraint
    WHERE contype = 'u'
      AND conname ~ '_key[0-9]+$'      -- only the numbered duplicates
    ORDER BY conrelid, conname
  LOOP
    base_name := regexp_replace(r.conname, '_key[0-9]+$', '_key');

    SELECT count(*) INTO constraint_count
    FROM pg_constraint
    WHERE conrelid = r.conrelid
      AND contype = 'u'
      AND conname LIKE base_name || '%';   -- base + all numbered siblings

    IF constraint_count > 1 THEN
      BEGIN
        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.table_name, r.conname);
        dropped := dropped + 1;
      EXCEPTION WHEN dependent_objects_still_exist THEN
        skipped := skipped + 1;
        RAISE NOTICE 'SKIPPED (FK target): %.%', r.table_name, r.conname;
      END;
    END IF;
  END LOOP;

  RAISE NOTICE 'Cleanup complete: % duplicate constraint(s) dropped, % skipped (FK targets)',
    dropped, skipped;
END $$;

-- Verify: remaining unique constraints per table
SELECT
  conrelid::regclass AS table_name,
  count(*) AS unique_constraints
FROM pg_constraint
WHERE contype = 'u'
GROUP BY conrelid
ORDER BY unique_constraints DESC;

-- Verify: any numbered duplicates left?
SELECT count(*) AS numbered_dups_left
FROM pg_constraint
WHERE contype = 'u' AND conname ~ '_key[0-9]+$';
