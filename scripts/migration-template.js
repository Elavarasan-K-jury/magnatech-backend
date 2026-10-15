/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║  MIGRATION TEMPLATE — copy this file into your service's migrations/     ║
 * ║  folder, rename it, uncomment ONE recipe. Never edit this template.      ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 *
 * ═══════════════════════════════════════════════════════════════════════════
 *  HOW ORM MIGRATIONS WORK (the standard Sequelize way — yes, exactly as you said)
 * ═══════════════════════════════════════════════════════════════════════════
 *
 *   To add a column you change TWO places, then run ONE command:
 *
 *   ┌─────────────────────────────────────────────────────────────────────┐
 *   │ 1. MODEL      apps/<service>/src/models/Part.js                    │
 *   │    foo: { type: DataTypes.TEXT, allowNull: true }                   │
 *   │    → tells your Node code the field EXISTS (read/write it)          │
 *   │                                                                     │
 *   │ 2. MIGRATION  apps/<service>/migrations/<timestamp>_add-foo.js      │
 *   │    up:   ADD COLUMN foo   →  down: DROP COLUMN foo                  │
 *   │    → tells the DATABASE to actually CREATE/REMOVE the column        │
 *   │                                                                     │
 *   │ 3. RUN        npm run migrate -- <service>   (or restart service)   │
 *   │    → migration executes ONCE, column is created, recorded in        │
 *   │      migrations_meta_<service> so it never runs twice               │
 *   └─────────────────────────────────────────────────────────────────────┘
 *
 *   MODEL  = what the application sees.   MIGRATION = what the database gets.
 *   The two must always describe the same thing. (sync({ alter: true }) also
 *   runs after migrations as a safety net, but the migration is the source
 *   of truth — it travels with your code to every environment.)
 *
 *   The functions below are NEVER called by hand — the migration runner calls
 *   up() once automatically. down() exists so the change can be undone.
 *   Official Sequelize docs: https://sequelize.org/docs/v6/other-topics/migrations/
 *   (same up/down + queryInterface API; we run it with umzug, Sequelize's
 *   officially documented "Programmatic usage")
 *
 * ═══════════════════════════════════════════════════════════════════════════
 *  STEP-BY-STEP: ADD A COLUMN
 * ═══════════════════════════════════════════════════════════════════════════
 *   1. Copy this file into the service folder, e.g.:
 *        cp scripts/migration-template.js \
 *           apps/material-service/migrations/20261015103000_add-parts-foo.js
 *      (name format: YYYYMMDDHHMMSS_<what-it-does>.js — sortable by time)
 *   2. Edit the MODEL:  add  foo: { type: DataTypes.TEXT, allowNull: true }
 *   3. Uncomment RECIPE 1 below (queryInterface.addColumn) — use the SAME
 *      type as in the model:  DataTypes.TEXT  ⇔  foo: { type: DataTypes.TEXT }
 *   4. Apply:   npm run migrate -- material-service   (or restart the service)
 *   5. Check:   npm run migrate:status   → your file shows under "executed"
 *   6. Commit the model change AND the migration file together.
 *
 *  GOLDEN RULES
 *   • Never edit a migration that already ran — add a NEW one instead.
 *   • up() = do the change (runs once).  down() = exact reverse.
 *   • Only *.js files in migrations/ are picked up (*.sql is ignored).
 *   • Generated files (*_create_<table>.js) are regenerated from the models —
 *     never edit them; change the model and run: npm run migrate:baseline
 */

'use strict'

/**
 * Standard sequelize-cli signature — identical to the official docs:
 * https://sequelize.org/docs/v6/other-topics/migrations/
 *
 *   queryInterface — runs schema changes (addColumn, addIndex, ...)
 *   Sequelize      — column types (Sequelize.STRING, Sequelize.TEXT, ...)
 *
 * @type {import('sequelize-cli').Migration}
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    // ════════════════════════════════════════════════════════════════════
    // RECIPE 1 — ADD A COLUMN  (official Sequelize queryInterface style)
    // Example: parts table gets a new optional text column called "foo".
    // Keep the type IDENTICAL to what you put in the model file.
    // ════════════════════════════════════════════════════════════════════
    // await queryInterface.addColumn('parts', 'foo', {
    //   type: Sequelize.TEXT,
    //   allowNull: true,          // optional column → true
    //   defaultValue: null,
    // })

    // ── Variant: NOT NULL with default (safe on tables with data) ────────
    // await queryInterface.addColumn('parts', 'foo', {
    //   type: Sequelize.STRING(100),
    //   allowNull: false,
    //   defaultValue: '',
    // })

    // ── Variant: other common types ──────────────────────────────────────
    // await queryInterface.addColumn('parts', 'quantity', {
    //   type: Sequelize.INTEGER,
    //   allowNull: false,
    //   defaultValue: 0,
    // })
    // await queryInterface.addColumn('parts', 'is_active', {
    //   type: Sequelize.BOOLEAN,
    //   allowNull: false,
    //   defaultValue: true,
    // })
    // await queryInterface.addColumn('parts', 'reference_id', {
    //   type: Sequelize.UUID,
    //   allowNull: true,
    // })

    // ════════════════════════════════════════════════════════════════════
    // RECIPE 2 — ADD AN INDEX (faster searches / unique values)
    // ════════════════════════════════════════════════════════════════════
    // await queryInterface.addIndex('parts', ['foo'], {
    //   name: 'idx_parts_foo',
    //   unique: false,            // true → no duplicate values allowed
    // })

    // ════════════════════════════════════════════════════════════════════
    // RECIPE 3 — DROP A COLUMN (must be mirrored in down() below)
    // ════════════════════════════════════════════════════════════════════
    // await queryInterface.removeColumn('parts', 'foo')

    // ════════════════════════════════════════════════════════════════════
    // RECIPE 4 — RENAME A COLUMN (data is kept)
    // ════════════════════════════════════════════════════════════════════
    // await queryInterface.renameColumn('parts', 'old_name', 'new_name')

    // ════════════════════════════════════════════════════════════════════
    // RECIPE 5 — CHANGE TYPE / NULLABILITY of an existing column
    // ════════════════════════════════════════════════════════════════════
    // await queryInterface.changeColumn('parts', 'foo', {
    //   type: Sequelize.STRING(200),
    //   allowNull: true,
    // })

    // ════════════════════════════════════════════════════════════════════
    // RECIPE 6 — RAW SQL (equivalent alternative — use when you need full
    // control, e.g. USING casts, partial indexes, CHECK constraints)
    // ════════════════════════════════════════════════════════════════════
    // await queryInterface.sequelize.query(`
    //   ALTER TABLE public.parts
    //   ADD COLUMN foo text,
    //   ADD COLUMN quantity integer NOT NULL DEFAULT 0
    // `)
    // await queryInterface.sequelize.query(`CREATE UNIQUE INDEX uq_parts_foo ON public.parts (foo)`)
    // await queryInterface.sequelize.query(`ALTER TABLE public.parts DROP COLUMN foo`)
    // await queryInterface.sequelize.query(`ALTER TABLE public.parts RENAME COLUMN old_name TO new_name`)
    // await queryInterface.sequelize.query(`ALTER TABLE public.parts ALTER COLUMN foo TYPE text USING foo::text`)

    // ════════════════════════════════════════════════════════════════════
    // RECIPE 7 — ADD A VALUE TO AN EXISTING ENUM TYPE (status fields)
    // One-way: PostgreSQL cannot remove enum values.
    // ════════════════════════════════════════════════════════════════════
    // await queryInterface.sequelize.query(`ALTER TYPE public.enum_parts_status ADD VALUE 'archived'`)

    // ════════════════════════════════════════════════════════════════════
    // RECIPE 8 — BACKFILL: fill the new column for rows that already exist
    // ════════════════════════════════════════════════════════════════════
    // await queryInterface.sequelize.query(`UPDATE public.parts SET foo = 'legacy' WHERE foo IS NULL`)
  },

  /**
   * down() = UNDO what up() did — the exact mirror, in reverse order.
   */
  async down(queryInterface, Sequelize) {
    // Mirror RECIPE 1 / 5:  drop the column that up() added
    // await queryInterface.removeColumn('parts', 'foo')

    // Mirror RECIPE 2:  drop the index that up() created
    // await queryInterface.removeIndex('parts', ['foo'])   // or by name:
    // await queryInterface.removeIndex('parts', 'idx_parts_foo')

    // Mirror RECIPE 3:  re-add the column that up() dropped
    //   ⚠ the data inside a dropped column is gone — this only re-creates it
    // await queryInterface.addColumn('parts', 'foo', { type: Sequelize.TEXT, allowNull: true })

    // Mirror RECIPE 4:  rename back
    // await queryInterface.renameColumn('parts', 'new_name', 'old_name')

    // RECIPE 7 (enum value) has no undo — PostgreSQL cannot remove values.
  },
}
