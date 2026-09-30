'use strict'

const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class DataWipe extends Model {}

DataWipe.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' },
    wipedAt: { type: DataTypes.DATE, allowNull: false },
    purgeAt: { type: DataTypes.DATE, allowNull: false },
    tableCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    dumpPath: { type: DataTypes.STRING(500), allowNull: false },
    filesStashed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdBy: { type: DataTypes.UUID, allowNull: true },
  },
  { sequelize, tableName: 'data_wipes', paranoid: false, indexes: [{ fields: ['status'] }] }
)

module.exports = DataWipe
