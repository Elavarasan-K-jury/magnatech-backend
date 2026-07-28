const File = require('./File')
const sequelize = require('../config/database')

module.exports = { File, sequelize }
module.exports.default = sequelize