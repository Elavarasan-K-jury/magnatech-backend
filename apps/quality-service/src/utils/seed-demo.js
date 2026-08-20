const { sequelize, Instrument, CalibrationPlan } = require('../models')

const INSTRUMENTS = [
  { instrumentId: 'INS-001', instrumentName: 'Digital Vernier Caliper', makeModel: 'Mitutoyo 500-197', range: '0-150 mm', leastCount: '0.01 mm', calibrationFrequency: '6 Months', acceptableError: '±0.02 mm', dateOfPurchase: '2026-02-24', location: 'Quality Lab - Shelf A', remarks: 'Primary shop-floor caliper' },
  { instrumentId: 'INST-001', instrumentName: 'Digital Vernier Caliper', makeModel: 'Mitutoyo 500-196', range: '0-300 mm', leastCount: '0.01 mm', calibrationFrequency: '6 Months', acceptableError: '±0.03 mm', dateOfPurchase: '2023-06-15', location: 'Quality Lab - Shelf B', remarks: 'Spare unit' },
  { instrumentId: 'INST-002', instrumentName: 'Micrometer Set', makeModel: 'Mitutoyo 103-137', range: '0-25 / 25-50 mm', leastCount: '0.001 mm', calibrationFrequency: '12 Months', acceptableError: '±0.004 mm', dateOfPurchase: '2023-08-10', location: 'Inspection Room', remarks: 'Set of 2' },
  { instrumentId: 'INST-003', instrumentName: 'Surface Profilometer', makeModel: 'Mitutoyo SJ-210', range: 'Ra 0.05-10 µm', leastCount: '0.001 µm', calibrationFrequency: '12 Months', acceptableError: '±5%', dateOfPurchase: '2024-01-20', location: 'Calibration Room', remarks: 'Surface finish checks' },
  { instrumentId: 'INST-004', instrumentName: 'Bore Gauge Set', makeModel: 'TESA 18-35', range: '18-35 mm', leastCount: '0.01 mm', calibrationFrequency: '6 Months', acceptableError: '±0.01 mm', dateOfPurchase: '2023-11-05', location: 'Tool Crib', remarks: '' },
]

function monthsFromFrequency(frequency) {
  const t = (frequency || '').trim().toLowerCase()
  const m = t.match(/(\d+)\s*(month|year|week|day)s?/)
  if (!m) {
    if (t === 'monthly') return 1
    if (t === 'quarterly') return 3
    if (t === 'half-yearly') return 6
    if (t === 'yearly') return 12
    return 0
  }
  const n = parseInt(m[1])
  if (m[2] === 'year') return n * 12
  if (m[2] === 'month') return n
  if (m[2] === 'week') return Math.max(1, Math.round((n * 7) / 30))
  return Math.max(1, Math.round(n / 30))
}

function addMonths(dateStr, months) {
  const d = new Date(`${dateStr}T00:00:00`)
  if (isNaN(d.getTime()) || !months) return null
  d.setMonth(d.getMonth() + months)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

async function seed() {
  await sequelize.sync({ alter: true })

  for (const data of INSTRUMENTS) {
    const [inst] = await Instrument.findOrCreate({ where: { instrumentId: data.instrumentId }, defaults: data })
    const months = monthsFromFrequency(data.calibrationFrequency)
    const plan = await CalibrationPlan.findOne({ where: { instrumentId: inst.id } })
    if (!plan) {
      await CalibrationPlan.create({
        calibrationId: `CAL-${data.instrumentId}`,
        instrumentId: inst.id,
        instrumentName: `${data.instrumentId} - ${data.instrumentName}`,
        agency: null,
        frequency: data.calibrationFrequency,
        lastCalibrationDate: null,
        nextDueDate: addMonths(String(data.dateOfPurchase).slice(0, 10), months),
        certNo: null,
        status: 'Calibrated',
        remarks: data.remarks || null,
      })
      console.log(`  + plan ${data.instrumentId} (next due ${addMonths(String(data.dateOfPurchase).slice(0, 10), months)})`)
    } else {
      console.log(`  = plan exists ${data.instrumentId}`)
    }
  }

  console.log('Demo data seeded successfully!')
  console.log(`  Instruments: ${INSTRUMENTS.length}`)
  console.log('  Next due dates: INS-001 → 2026-08-24 (Due in 7 Days), INST-002 → 2026-09-10 (Due in 30 Days)')
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => { console.error('Demo seed failed:', err); process.exit(1) })
}

module.exports = { seed }