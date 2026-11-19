'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "competencies_name"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "training_plans_plan_id"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "training_assignments_assignment_id"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "training_items_item_id"')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "competencies_plant_name" ON "competencies" ("plant_id", "name")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "training_plans_plant_plan_id" ON "training_plans" ("plant_id", "plan_id")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "training_assignments_plant_assignment_id" ON "training_assignments" ("plant_id", "assignment_id")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "training_items_plant_item_id" ON "training_items" ("plant_id", "item_id")')
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "competencies_plant_name"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "training_plans_plant_plan_id"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "training_assignments_plant_assignment_id"')
    await queryInterface.sequelize.query('DROP INDEX IF EXISTS "training_items_plant_item_id"')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "competencies_name" ON "competencies" ("name")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "training_plans_plan_id" ON "training_plans" ("plan_id")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "training_assignments_assignment_id" ON "training_assignments" ("assignment_id")')
    await queryInterface.sequelize.query('CREATE UNIQUE INDEX IF NOT EXISTS "training_items_item_id" ON "training_items" ("item_id")')
  },
}
