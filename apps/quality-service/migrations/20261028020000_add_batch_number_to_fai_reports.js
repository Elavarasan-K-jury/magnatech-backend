'use strict'

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable('fai_reports');
    if (!table.batch_number) {
      await queryInterface.addColumn('fai_reports', 'batch_number', {
        type: Sequelize.STRING(255),
        allowNull: true,
      });
    }
  },
  async down(queryInterface) {
    const table = await queryInterface.describeTable('fai_reports');
    if (table.batch_number) {
      await queryInterface.removeColumn('fai_reports', 'batch_number');
    }
  },
};
