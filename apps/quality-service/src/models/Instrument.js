const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Instrument extends Model {}

Instrument.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    instrumentId: { type: DataTypes.STRING, allowNull: false, field: 'instrument_id' },
    instrumentName: { type: DataTypes.STRING, allowNull: false, field: 'instrument_name' },
    type: { type: DataTypes.STRING, allowNull: false, field: 'type' },
    range: { type: DataTypes.STRING, allowNull: true, field: 'range' },
    leastCount: { type: DataTypes.STRING, allowNull: true, field: 'least_count' },
    makeModel: { type: DataTypes.STRING, allowNull: true, field: 'make_model' },
    location: { type: DataTypes.STRING, allowNull: true, field: 'location' },
    calibrationStatus: { type: DataTypes.STRING, allowNull: false, field: 'calibration_status' },
    remarks: { type: DataTypes.STRING, allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'instruments', paranoid: true }
)

module.exports = Instrument
