const { Sequelize } = require('sequelize')
const { createSequelizeConnection } = require('@aerospace/shared-utils')
const { config } = require('./index')

const sequelize = createSequelizeConnection(Sequelize, config.db, config.nodeEnv)

module.exports = sequelize
