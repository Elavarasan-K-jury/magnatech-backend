'use strict'

module.exports = {
  async up(queryInterface, Sequelize) {
    const rows = await queryInterface.sequelize.query(
      "SELECT to_regclass('public.plants') AS t",
      { type: 'SELECT' }
    )
    if (rows[0].t) return

    await queryInterface.createTable('plants', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      name: { type: Sequelize.STRING(200), allowNull: false },
      code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      address: { type: Sequelize.TEXT },
      city: { type: Sequelize.STRING(100) },
      state: { type: Sequelize.STRING(100) },
      country: { type: Sequelize.STRING(100) },
      pincode: { type: Sequelize.STRING(20) },
      phone: { type: Sequelize.STRING(30) },
      email: { type: Sequelize.STRING(200) },
      gst_number: { type: Sequelize.STRING(50) },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE },
    })
    await queryInterface.addIndex('plants', ['is_active'])
  },

  async down(queryInterface) {
    await queryInterface.dropTable('plants')
  },
}
