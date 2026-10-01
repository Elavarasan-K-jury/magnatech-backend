'use strict'

const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class BackupConfig extends Model {}

BackupConfig.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    enabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    frequency: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'monthly' },
    emailEnabled: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    emailTo: { type: DataTypes.STRING(300), allowNull: true },
    lastRunAt: { type: DataTypes.DATE, allowNull: true },
    nextRunAt: { type: DataTypes.DATE, allowNull: true },
  },
  { sequelize, tableName: 'backup_configs', paranoid: false }
)

module.exports = BackupConfig
