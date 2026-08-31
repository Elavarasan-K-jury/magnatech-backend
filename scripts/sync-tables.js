const path = require('path')

const services = ['auth', 'file', 'material', 'sales', 'engineering', 'production', 'maintenance', 'quality', 'settings', 'training']

async function main() {
  for (const s of services) {
    try {
      const { sequelize } = require(path.resolve(__dirname, `../apps/${s}-service/src/models`))
      await sequelize.sync({ alter: true })
      await sequelize.close()
      console.log(`[sync] ${s}-service: OK`)
    } catch (e) {
      console.error(`[sync] ${s}-service: FAILED -> ${e.message}`)
    }
  }
  process.exit(0)
}

main()