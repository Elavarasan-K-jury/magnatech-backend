'use strict'

const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Backup extends Model {}

Backup.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    type: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'manual' },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'running' },
    filePath: { type: DataTypes.STRING(500), allowNull: false },
    sizeBytes: { type: DataTypes.BIGINT, allowNull: false, defaultValue: 0 },
    emailed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    emailError: { type: DataTypes.TEXT, allowNull: true },
    error: { type: DataTypes.TEXT, allowNull: true },
    createdBy: { type: DataTypes.UUID, allowNull: true },
  },
  { sequelize, tableName: 'backups', paranoid: false, indexes: [{ fields: ['status'] }] }
)

module.exports = Backup
