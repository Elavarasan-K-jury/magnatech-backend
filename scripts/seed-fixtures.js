const { sequelize, FixtureDetail } = require('../apps/production-service/src/models')

const FIXTURES = [
  { fixtureId: 'FX-001', fixtureName: 'VMC-3Jaw Chuck 6"', linkedPartNumber: 'PRT-1001', linkedMachine: 'VMC-02', condition: 'Good', location: 'Tool Crib A', lastMaintenanceDate: '2026-05-12', remarks: 'Soft jaws replaced last month' },
  { fixtureId: 'FX-002', fixtureName: 'VMC-4Jaw Chuck 8"', linkedPartNumber: 'PRT-1002', linkedMachine: 'VMC-03', condition: 'Good', location: 'Tool Crib A', lastMaintenanceDate: '2026-06-02', remarks: null },
  { fixtureId: 'FX-003', fixtureName: 'Milling Vise 4" (Kurt)', linkedPartNumber: 'PRT-2003', linkedMachine: 'VMC-02', condition: 'Good', location: 'Tool Crib B', lastMaintenanceDate: '2026-04-18', remarks: 'Regular jaw cleaning required' },
  { fixtureId: 'FX-004', fixtureName: 'Milling Vise 6" (Kurt)', linkedPartNumber: 'PRT-2004', linkedMachine: 'VMC-04', condition: 'Fair', location: 'Tool Crib B', lastMaintenanceDate: '2026-03-25', remarks: 'Jaws show minor wear' },
  { fixtureId: 'FX-005', fixtureName: 'CNC Lathe Collet Chuck C5', linkedPartNumber: 'PRT-3005', linkedMachine: 'CNC Lathe #1', condition: 'Good', location: 'Tool Crib C', lastMaintenanceDate: '2026-06-20', remarks: null },
  { fixtureId: 'FX-006', fixtureName: 'CNC Lathe 3-Jaw Chuck 10"', linkedPartNumber: 'PRT-3006', linkedMachine: 'CNC Lathe #2', condition: 'Good', location: 'Tool Crib C', lastMaintenanceDate: '2026-05-30', remarks: null },
  { fixtureId: 'FX-007', fixtureName: '5-Axis Tombstone T-Slot', linkedPartNumber: 'PRT-4007', linkedMachine: '5-Axis CNC Mill #1', condition: 'Good', location: 'Tool Crib D', lastMaintenanceDate: '2026-05-05', remarks: 'Torque-Test due next month' },
  { fixtureId: 'FX-008', fixtureName: 'Angle Plate 90 Degree', linkedPartNumber: 'PRT-4008', linkedMachine: '5-Axis CNC Mill #2', condition: 'Fair', location: 'Tool Crib D', lastMaintenanceDate: '2026-02-14', remarks: null },
  { fixtureId: 'FX-009', fixtureName: 'Vacuum Chuck 600x400', linkedPartNumber: 'PRT-5009', linkedMachine: 'VMC-05', condition: 'Good', location: 'Tool Crib E', lastMaintenanceDate: '2026-06-28', remarks: 'Seals replaced' },
  { fixtureId: 'FX-010', fixtureName: 'Soft Jaw Set (Aluminium)', linkedPartNumber: 'PRT-5010', linkedMachine: 'VMC-02', condition: 'Good', location: 'Tool Crib A', lastMaintenanceDate: '2026-07-01', remarks: 'Matched set for PRT-1001' },
]

async function seed() {
  await sequelize.authenticate()
  const existing = await FixtureDetail.findAll({ attributes: ['fixtureId'] })
  const existingIds = new Set(existing.map((f) => f.fixtureId))
  const missing = FIXTURES.filter((f) => !existingIds.has(f.fixtureId))
  if (missing.length === 0) {
    console.log(`SKIP - all ${FIXTURES.length} fixtures already exist`)
    process.exit(0)
  }
  await FixtureDetail.bulkCreate(missing)
  const count = await FixtureDetail.count()
  console.log(`SEEDED - ${missing.length} new fixtures created (${count} total)`)
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})