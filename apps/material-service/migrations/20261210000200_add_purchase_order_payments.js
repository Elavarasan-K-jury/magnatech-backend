'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('purchase_orders', 'has_advance_payment', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    })
    await queryInterface.addColumn('purchase_orders', 'paid_amount', {
      type: Sequelize.DECIMAL(15, 2),
      allowNull: false,
      defaultValue: 0,
    })
    await queryInterface.addColumn('purchase_orders', 'payment_status', {
      type: Sequelize.STRING(20),
      allowNull: false,
      defaultValue: 'unpaid',
    })
    await queryInterface.addIndex('purchase_orders', ['payment_status'], {
      name: 'purchase_orders_payment_status',
    })

    await queryInterface.createTable('purchase_order_payments', {
      id: { type: Sequelize.UUID, allowNull: false, primaryKey: true, defaultValue: Sequelize.UUIDV4 },
      plant_id: { type: Sequelize.UUID, allowNull: false },
      purchase_order_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'purchase_orders', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      payment_type: { type: Sequelize.STRING(20), allowNull: false },
      amount: { type: Sequelize.DECIMAL(15, 2), allowNull: false },
      payment_date: { type: Sequelize.DATEONLY },
      reference: { type: Sequelize.STRING(100) },
      notes: { type: Sequelize.TEXT },
      created_by: { type: Sequelize.UUID },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE },
    })

    await queryInterface.addIndex('purchase_order_payments', ['purchase_order_id'], {
      name: 'purchase_order_payments_po',
    })
    await queryInterface.addIndex('purchase_order_payments', ['payment_type'], {
      name: 'purchase_order_payments_type',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('purchase_order_payments')
    await queryInterface.removeIndex('purchase_orders', 'purchase_orders_payment_status')
    await queryInterface.removeColumn('purchase_orders', 'payment_status')
    await queryInterface.removeColumn('purchase_orders', 'paid_amount')
    await queryInterface.removeColumn('purchase_orders', 'has_advance_payment')
  },
}
