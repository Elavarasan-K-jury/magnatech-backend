const SupplierScope = require('./SupplierScope')
const CustomerSegment = require('./CustomerSegment')
const NameConfiguration = require('./NameConfiguration')
const DocumentSeries = require('./DocumentSeries')
const MachineType = require('./MachineType')
const Unit = require('./Unit')
const Company = require('./Company')
const SkillMatrixField = require('./SkillMatrixField')
const DataWipe = require('./DataWipe')
const Backup = require('./Backup')
const BackupConfig = require('./BackupConfig')
const sequelize = require('../config/database')

module.exports = { SupplierScope, CustomerSegment, NameConfiguration, DocumentSeries, MachineType, Unit, Company, SkillMatrixField, DataWipe, Backup, BackupConfig, sequelize }
module.exports.default = sequelize