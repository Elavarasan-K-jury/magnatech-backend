const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')

class Instrument extends Model {}

Instrument.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    instrumentId: { type: DataTypes.STRING, allowNull: false, field: 'instrument_id' },
    instrumentName: { type: DataTypes.STRING, allowNull: false, field: 'instrument_name' },
    makeModel: { type: DataTypes.STRING, allowNull: true, field: 'make_model' },
    range: { type: DataTypes.STRING, allowNull: true, field: 'range' },
    leastCount: { type: DataTypes.STRING, allowNull: true, field: 'least_count' },
    calibrationFrequency: { type: DataTypes.STRING, allowNull: true, field: 'calibration_frequency' },
    acceptableError: { type: DataTypes.STRING, allowNull: true, field: 'acceptable_error' },
    dateOfPurchase: { type: DataTypes.DATEONLY, allowNull: true, field: 'date_of_purchase' },
    location: { type: DataTypes.STRING, allowNull: true, field: 'location' },
    remarks: { type: DataTypes.STRING, allowNull: true, field: 'remarks' },
  },
  { sequelize, tableName: 'instruments', paranoid: true }
)

module.exports = Instrument