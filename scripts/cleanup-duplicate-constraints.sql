-- cleanup-duplicate-constraints.sql
-- Run this to remove ALL duplicate unique constraints created by Sequelize sync
-- Usage: sudo -u postgres psql -d aerospace_erp -f cleanup-duplicate-constraints.sql

DO $$
DECLARE
  r RECORD;
  constraint_count INTEGER;
  base_name TEXT;
BEGIN
  -- Find all tables with duplicate unique constraints
  FOR r IN
    SELECT conrelid::regclass AS table_name, conname
    FROM pg_constraint
    WHERE contype = 'u'
    AND conname LIKE '%_key%'
  LOOP
    -- Extract base constraint name (remove trailing numbers)
    base_name := regexp_replace(r.conname, '_key\d+$', '_key');

    -- Count constraints with same base name on same table
    SELECT count(*) INTO constraint_count
    FROM pg_constraint
    WHERE conrelid = r.table_name
    AND contype = 'u'
    AND conname LIKE base_name || '%';

    -- If more than 1, drop all except the base
    IF constraint_count > 1 THEN
      EXECUTE 'ALTER TABLE ' || r.table_name || ' DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
      RAISE NOTICE 'Dropped: %.%', r.table_name, r.conname;
    END IF;
  END LOOP;

  RAISE NOTICE 'Cleanup complete!';
END $$;

-- Verify: show remaining unique constraints per table
SELECT
  conrelid::regclass AS table_name,
  count(*) AS unique_constraints
FROM pg_constraint
WHERE contype = 'u'
GROUP BY conrelid
ORDER BY unique_constraints DESC;
