'use strict'

// Sub Assembly module: product-linked sub assemblies, their raw material lines,
// and BOM attribution/order columns.
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.sub_assemblies') AS sub, to_regclass('public.sub_assembly_materials') AS mat",
      { type: 'SELECT' }
    )
    const existing = tables[0] || {}

    if (!existing.sub) {
      await queryInterface.createTable('sub_assemblies', {
        id: {
          type: Sequelize.UUID,
          allowNull: false,
          primaryKey: true,
          defaultValue: Sequelize.UUIDV4,
        },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        product_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: { model: 'products', key: 'id' },
          onDelete: 'RESTRICT',
        },
        code: { type: Sequelize.STRING(100), allowNull: false },
        name: { type: Sequelize.STRING(200), allowNull: false },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
        deleted_at: { type: Sequelize.DATE },
      })

      await queryInterface.addIndex('sub_assemblies', ['plant_id', 'product_id'], {
        name: 'sub_assemblies_plant_product',
      })
      await queryInterface.sequelize.query(
        'CREATE UNIQUE INDEX IF NOT EXISTS "sub_assemblies_plant_code" ON "sub_assemblies" ("plant_id", lower("code")) WHERE "deleted_at" IS NULL'
      )
      await queryInterface.sequelize.query(
        'CREATE UNIQUE INDEX IF NOT EXISTS "sub_assemblies_product_name" ON "sub_assemblies" ("plant_id", "product_id", lower("name")) WHERE "deleted_at" IS NULL'
      )
    }

    if (!existing.mat) {
      await queryInterface.createTable('sub_assembly_materials', {
        id: {
          type: Sequelize.UUID,
          allowNull: false,
          primaryKey: true,
          defaultValue: Sequelize.UUIDV4,
        },
        plant_id: { type: Sequelize.UUID, allowNull: false },
        sub_assembly_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: { model: 'sub_assemblies', key: 'id' },
          onDelete: 'CASCADE',
        },
        part_id: {
          type: Sequelize.UUID,
          allowNull: false,
          references: { model: 'parts', key: 'id' },
          onDelete: 'RESTRICT',
        },
        part_no: { type: Sequelize.STRING(100), allowNull: false },
        part_name: { type: Sequelize.STRING(500), allowNull: false },
        quantity_required: { type: Sequelize.DECIMAL(15, 4), allowNull: false },
        unit: { type: Sequelize.STRING(50), allowNull: false },
        sequence_no: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
        created_at: { type: Sequelize.DATE, allowNull: false },
        updated_at: { type: Sequelize.DATE, allowNull: false },
        deleted_at: { type: Sequelize.DATE },
      })

      await queryInterface.addIndex('sub_assembly_materials', ['sub_assembly_id'], {
        name: 'sub_assembly_materials_sub',
      })
      await queryInterface.addIndex('sub_assembly_materials', ['part_id'], {
        name: 'sub_assembly_materials_part',
      })
    }

    const bomColumns = await queryInterface.describeTable('boms')
    if (!bomColumns.sub_assembly_id) {
      await queryInterface.addColumn('boms', 'sub_assembly_id', { type: Sequelize.UUID, allowNull: true })
    }
    if (!bomColumns.sub_assembly_code) {
      await queryInterface.addColumn('boms', 'sub_assembly_code', { type: Sequelize.STRING(100), allowNull: true })
    }
    if (!bomColumns.sub_assembly_name) {
      await queryInterface.addColumn('boms', 'sub_assembly_name', { type: Sequelize.STRING(500), allowNull: true })
    }
    if (!bomColumns.sub_assembly_qty) {
      await queryInterface.addColumn('boms', 'sub_assembly_qty', { type: Sequelize.DECIMAL(15, 4), allowNull: true })
    }
    if (!bomColumns.sequence_no) {
      await queryInterface.addColumn('boms', 'sequence_no', { type: Sequelize.INTEGER, allowNull: true })
    }
    await queryInterface.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "boms_sub_assembly" ON "boms" ("sub_assembly_id")'
    )
  },

  async down(queryInterface) {
    const bomColumns = await queryInterface.describeTable('boms')
    for (const column of ['sequence_no', 'sub_assembly_qty', 'sub_assembly_name', 'sub_assembly_code', 'sub_assembly_id']) {
      if (bomColumns[column]) await queryInterface.removeColumn('boms', column)
    }
    await queryInterface.dropTable('sub_assembly_materials')
    await queryInterface.dropTable('sub_assemblies')
  },
}
