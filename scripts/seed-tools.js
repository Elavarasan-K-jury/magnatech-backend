const { sequelize, Tool } = require('../apps/production-service/src/models')

const TOOLS = [
  { partNumber: 'T01-EM-08MM', description: 'End Mill 8mm, 4-flute, carbide', preferredHolder: 'BT40 ER32 Collet', operation: 'CNC Milling', overhang: '25mm', cuttingMinutes: '150', toolLife: '480 mins' },
  { partNumber: 'T02-EM-10MM', description: 'End Mill 10mm, 4-flute, carbide', preferredHolder: 'BT40 ER32 Collet', operation: 'CNC Milling', overhang: '30mm', cuttingMinutes: '120', toolLife: '500 mins' },
  { partNumber: 'T03-FM-63MM', description: 'Face Mill 63mm, 5 inserts, PVD coated', preferredHolder: 'BT40 Face Mill Arbor', operation: 'CNC Milling', overhang: '40mm', cuttingMinutes: '90', toolLife: '360 mins' },
  { partNumber: 'T04-DRL-06MM', description: 'HSS Twist Drill 6mm', preferredHolder: 'BT40 ER32 Collet', operation: 'Drilling', overhang: '45mm', cuttingMinutes: '200', toolLife: '300 mins' },
  { partNumber: 'T05-CB-12MM', description: 'Carbide Spot Drill / Center Drill 12mm 90deg', preferredHolder: 'BT40 ER32 Collet', operation: 'Drilling', overhang: '28mm', cuttingMinutes: '180', toolLife: '420 mins' },
  { partNumber: 'T06-TAP-M10', description: 'Machine Tap M10x1.5, spiral flute', preferredHolder: 'BT40 Tap Holder', operation: 'Tapping', overhang: '50mm', cuttingMinutes: '80', toolLife: '250 mins' },
  { partNumber: 'T07-BORE-32MM', description: 'Boring Bar 32mm head, fine adjustment', preferredHolder: 'BT40 Boring Head', operation: 'CNC Turning', overhang: '60mm', cuttingMinutes: '70', toolLife: '300 mins' },
  { partNumber: 'T08-CN-TNMG', description: 'CNMG 120408 Turning Insert Tool Holder', preferredHolder: 'BT40 Turning Holder', operation: 'CNC Turning', overhang: '55mm', cuttingMinutes: '110', toolLife: '450 mins' },
  { partNumber: 'T09-RM-06MM', description: 'Roughing End Mill 6mm, 3-flute', preferredHolder: 'BT40 ER32 Collet', operation: 'CNC Milling', overhang: '22mm', cuttingMinutes: '170', toolLife: '380 mins' },
  { partNumber: 'T10-BAL-80MM', description: 'Ball Nose End Mill 8mm, 2-flute', preferredHolder: 'BT40 ER32 Collet', operation: 'CNC Milling (Finishing)', overhang: '35mm', cuttingMinutes: '95', toolLife: '320 mins' },
]

async function seed() {
  await sequelize.authenticate()
  const existing = await Tool.count()
  if (existing > 0) {
    console.log(`SKIP - ${existing} tools already exist`)
    process.exit(0)
  }
  await Tool.bulkCreate(TOOLS)
  const count = await Tool.count()
  console.log(`SEEDED - ${count} tools created`)
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})
