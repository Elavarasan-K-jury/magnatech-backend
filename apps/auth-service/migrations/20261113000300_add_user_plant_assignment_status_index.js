/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.addIndex('user_plant_assignments', ['user_id', 'status', 'valid_from'], {
      name: 'user_plant_assignments_user_status_valid_from',
    })
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('user_plant_assignments', 'user_plant_assignments_user_status_valid_from')
  },
}
