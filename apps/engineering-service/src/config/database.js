const { Sequelize } = require('sequelize')
const { config } = require('./index')
const { createSequelizeConnection } = require('@aerospace/shared-utils')

const sequelize = createSequelizeConnection(Sequelize, config.db, config.nodeEnv)

module.exports = sequelize
