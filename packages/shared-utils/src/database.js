function createSequelizeConnection(Sequelize, dbConfig, nodeEnv) {
  // Postgres DECIMAL/NUMERIC arrives as a string ("100.0000") and Sequelize's
  // default parse is identity, so every JSON response leaked trailing-zero
  // strings that then failed zod z.number() validation on edit-resave.
  // Coerce to JS numbers once, centrally, for all services.
  try {
    const pgDataTypes = require('sequelize/lib/data-types').postgres
    const DECIMAL = Object.values(pgDataTypes).find((t) => t && t.key === 'DECIMAL')
    if (DECIMAL && typeof DECIMAL.parse === 'function') {
      DECIMAL.parse = (value) => (value === null || value === undefined ? value : Number(value))
    }
  } catch (_) { /* sequelize not resolvable from here — leave DECIMAL as string */ }

  return new Sequelize(dbConfig.name, dbConfig.user, dbConfig.password, {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: 'postgres',
    logging: nodeEnv === 'development' ? console.log : false,
    pool: { max: 10, min: 0, acquire: 30000, idle: 10000 },
    define: { timestamps: true, underscored: true, paranoid: true },
  })
}

module.exports = { createSequelizeConnection }
