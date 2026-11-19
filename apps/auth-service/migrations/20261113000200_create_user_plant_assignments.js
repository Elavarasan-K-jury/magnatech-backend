'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.user_plant_assignments') AS t",
      { type: 'SELECT' }
    )
    if (rows[0].t) return

    await queryInterface.createTable('user_plant_assignments', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      plant_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'plants', key: 'id' },
        onDelete: 'RESTRICT',
      },
      is_primary: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      status: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'active' },
      valid_from: { type: Sequelize.DATE, allowNull: false },
      valid_to: { type: Sequelize.DATE },
      transfer_group_id: { type: Sequelize.UUID },
      reason: { type: Sequelize.TEXT },
      assigned_by: { type: Sequelize.UUID },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
    })
    await queryInterface.addIndex('user_plant_assignments', ['user_id', 'valid_from'])
    await queryInterface.addIndex('user_plant_assignments', ['user_id', 'valid_to'])
    await queryInterface.addIndex('user_plant_assignments', ['plant_id'])
    await queryInterface.addIndex('user_plant_assignments', ['transfer_group_id'])
  },

  async down(queryInterface) {
    await queryInterface.dropTable('user_plant_assignments')
  },
}
