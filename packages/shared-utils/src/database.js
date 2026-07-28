function createSequelizeConnection(Sequelize, dbConfig, nodeEnv) {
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
