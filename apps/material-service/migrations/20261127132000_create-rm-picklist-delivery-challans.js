'use strict'

// Migration: create-rm-picklist-delivery-challans
// Service:   material-service
//
// Stores the saved Job Work Delivery Challan fields for an RM picklist issue
// so the challan can be reopened, reprinted, and re-exported later.

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('rm_picklist_delivery_challans', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      plant_id: { type: Sequelize.UUID, allowNull: false },
      outsourcing_order_id: { type: Sequelize.UUID, allowNull: false },
      issue_no: { type: Sequelize.STRING(100), allowNull: false },
      challan_no: { type: Sequelize.STRING(100), allowNull: true },
      challan_date: { type: Sequelize.DATEONLY, allowNull: true },
      nature_of_job_work: { type: Sequelize.STRING(500), allowNull: true },
      mode_of_transport: { type: Sequelize.STRING(100), allowNull: true },
      issue_at: { type: Sequelize.DATE, allowNull: true },
      expected_duration: { type: Sequelize.STRING(100), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false },
      updated_at: { type: Sequelize.DATE, allowNull: false },
      deleted_at: { type: Sequelize.DATE, allowNull: true },
    })

    await queryInterface.addIndex('rm_picklist_delivery_challans', ['plant_id', 'issue_no'], {
      name: 'rm_picklist_dc_plant_issue_unique',
      unique: true,
    })
    await queryInterface.addIndex('rm_picklist_delivery_challans', ['outsourcing_order_id'], {
      name: 'rm_picklist_dc_order',
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('rm_picklist_delivery_challans')
  },
}
