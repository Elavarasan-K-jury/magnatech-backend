'use strict'

const crypto = require('crypto')

const INDEX_NAME = 'outsourcing_orders_rm_picklist_number'
const PREFIX = 'RM-PL-'

function randomNumber() {
  return `${PREFIX}${crypto.randomInt(100000, 1000000)}`
}

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('outsourcing_orders', 'rm_picklist_number', {
      type: Sequelize.STRING(100),
      allowNull: true,
    })

    const [existing] = await queryInterface.sequelize.query(
      'SELECT rm_picklist_number FROM outsourcing_orders WHERE rm_picklist_number IS NOT NULL'
    )
    const used = new Set(existing.map((row) => row.rm_picklist_number))

    const [missing] = await queryInterface.sequelize.query(
      'SELECT id FROM outsourcing_orders WHERE rm_picklist_number IS NULL'
    )
    for (const row of missing) {
      let number = randomNumber()
      while (used.has(number)) number = randomNumber()
      used.add(number)
      await queryInterface.sequelize.query(
        'UPDATE outsourcing_orders SET rm_picklist_number = :number WHERE id = :id',
        { replacements: { number, id: row.id } }
      )
    }

    await queryInterface.addIndex('outsourcing_orders', ['rm_picklist_number'], {
      name: INDEX_NAME,
      unique: true,
    })
  },

  async down(queryInterface) {
    await queryInterface.removeIndex('outsourcing_orders', INDEX_NAME)
    await queryInterface.removeColumn('outsourcing_orders', 'rm_picklist_number')
  },
}
