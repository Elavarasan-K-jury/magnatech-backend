const { sequelize, File } = require('../models')

async function seed() {
  await sequelize.sync({ force: true })

  const files = [
    {
      originalName: 'drawing-001.pdf',
      key: 'uploads/drawing-001.pdf',
      mimetype: 'application/pdf',
      size: 245760,
      provider: 'local',
    },
    {
      originalName: 'process-sheet-A4.xlsx',
      key: 'uploads/process-sheet-A4.xlsx',
      mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      size: 102400,
      provider: 'local',
    },
    {
      originalName: 'quality-report-Q3.xlsx',
      key: 'uploads/quality-report-Q3.xlsx',
      mimetype: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      size: 51200,
      provider: 'local',
    },
  ]

  await File.bulkCreate(files)
  console.log(`Seeded ${files.length} files`)
  process.exit(0)
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1) })