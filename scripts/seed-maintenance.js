const { sequelize, MachineDetail, PlannedMaintenance, MaintenanceDetail } = require('../apps/maintenance-service/src/models')

const MACHINES = [
  {
    machineId: 'MCH-001', machineName: '5-Axis CNC Mill #1', machineType: 'CNC Milling',
    makeModel: 'Mazak VARIAXIS i-700', location: 'Section A', status: 'Running',
    installationDate: '2023-03-10', lastMaintenanceDate: '2026-08-11',
    maintenanceTypes: ['Daily', 'Monthly', 'Quarterly'],
    remarks: 'Flagship 5-axis cell',
  },
  {
    machineId: 'MCH-002', machineName: '5-Axis CNC Mill #2', machineType: 'CNC Milling',
    makeModel: 'DMG MORI DMU 50', location: 'Section A', status: 'Running',
    installationDate: '2024-06-01', lastMaintenanceDate: '2026-08-10',
    maintenanceTypes: ['Weekly', 'Monthly'],
    remarks: null,
  },
  {
    machineId: 'MCH-003', machineName: 'CNC Lathe #1', machineType: 'CNC Turning',
    makeModel: 'Fanuc Series Oi-TF', location: 'Section B', status: 'Under Repair',
    installationDate: '2022-11-15', lastMaintenanceDate: '2026-08-08',
    maintenanceTypes: ['Daily', 'Weekly', 'Half Year'],
    remarks: 'Spindle bearing replaced on 2026-08-08',
  },
  {
    machineId: 'MCH-004', machineName: 'Band Saw #1', machineType: 'Cutting',
    makeModel: 'Amada HFA-330', location: 'Section C', status: 'Running',
    installationDate: '2021-04-20', lastMaintenanceDate: '2026-07-25',
    maintenanceTypes: ['Monthly', 'Quarterly'],
    remarks: null,
  },
  {
    machineId: 'MCH-005', machineName: 'VMC-02', machineType: 'CNC Milling',
    makeModel: 'Haas VF-2', location: 'Section A', status: 'Running',
    installationDate: '2023-09-05', lastMaintenanceDate: '2026-08-12',
    maintenanceTypes: ['Weekly', 'Monthly', 'Yearly'],
    remarks: 'High-volume job shop workhorse',
  },
]

const PLANS = [
  { machineId: 'MCH-001', frequency: 'Daily', frequencyValue: 1, lastDoneDate: '2026-08-12', nextDueDate: '2026-08-13', checkpoints: [{ id: 'cp-d1', text: 'Check coolant level' }, { id: 'cp-d2', text: 'Verify spindle warm-up cycle' }] },
  { machineId: 'MCH-001', frequency: 'Monthly', frequencyValue: 1, lastDoneDate: '2026-07-10', nextDueDate: '2026-08-10', checkpoints: [{ id: 'cp-m1', text: 'Lubricate X/Y/Z axis rails' }, { id: 'cp-m2', text: 'Inspect hydraulic pressure' }] },
  { machineId: 'MCH-001', frequency: 'Quarterly', frequencyValue: 1, lastDoneDate: '2026-05-15', nextDueDate: '2026-08-15', checkpoints: [{ id: 'cp-q1', text: 'Calibrate probe' }, { id: 'cp-q2', text: 'Check spindle taper runout' }] },
  { machineId: 'MCH-002', frequency: 'Weekly', frequencyValue: 1, lastDoneDate: '2026-08-06', nextDueDate: '2026-08-13', checkpoints: [{ id: 'cp-w1', text: 'Clean chip conveyor' }, { id: 'cp-w2', text: 'Check air filter' }] },
  { machineId: 'MCH-002', frequency: 'Monthly', frequencyValue: 1, lastDoneDate: '2026-06-20', nextDueDate: '2026-07-20', checkpoints: [{ id: 'cp-m1', text: 'Lubricate axis rails' }, { id: 'cp-m2', text: 'Inspect tool magazine' }] },
  { machineId: 'MCH-003', frequency: 'Daily', frequencyValue: 1, lastDoneDate: '2026-08-09', nextDueDate: '2026-08-10', checkpoints: [{ id: 'cp-d1', text: 'Check hydraulic oil level' }] },
  { machineId: 'MCH-003', frequency: 'Weekly', frequencyValue: 1, lastDoneDate: '2026-08-05', nextDueDate: '2026-08-12', checkpoints: [{ id: 'cp-w1', text: 'Clean chuck jaws' }, { id: 'cp-w2', text: 'Verify tailstock alignment' }] },
  { machineId: 'MCH-003', frequency: 'Half Year', frequencyValue: 1, lastDoneDate: '2026-02-10', nextDueDate: '2026-08-10', checkpoints: [{ id: 'cp-h1', text: 'Replace spindle oil' }, { id: 'cp-h2', text: 'Check backlash compensation' }] },
  { machineId: 'MCH-004', frequency: 'Monthly', frequencyValue: 1, lastDoneDate: '2026-07-25', nextDueDate: '2026-08-25', checkpoints: [{ id: 'cp-m1', text: 'Check blade tension' }, { id: 'cp-m2', text: 'Lubricate guide rails' }] },
  { machineId: 'MCH-004', frequency: 'Quarterly', frequencyValue: 1, lastDoneDate: '2026-05-01', nextDueDate: '2026-08-01', checkpoints: [{ id: 'cp-q1', text: 'Inspect drive belt' }, { id: 'cp-q2', text: 'Calibrate feed rate' }] },
  { machineId: 'MCH-005', frequency: 'Weekly', frequencyValue: 1, lastDoneDate: '2026-08-10', nextDueDate: '2026-08-17', checkpoints: [{ id: 'cp-w1', text: 'Clean chip pan' }, { id: 'cp-w2', text: 'Check coolant concentration' }] },
  { machineId: 'MCH-005', frequency: 'Monthly', frequencyValue: 1, lastDoneDate: '2026-07-15', nextDueDate: '2026-08-15', checkpoints: [{ id: 'cp-m1', text: 'Lubricate axis rails' }, { id: 'cp-m2', text: 'Inspect spindle drawbar' }] },
  { machineId: 'MCH-005', frequency: 'Yearly', frequencyValue: 1, lastDoneDate: '2025-09-01', nextDueDate: '2026-09-01', checkpoints: [{ id: 'cp-y1', text: 'Full ballbar test' }, { id: 'cp-y2', text: 'Replace way wipers' }] },
]

const MAINTENANCE_DETAILS = [
  {
    maintenanceNo: 'MT-20260810-001', date: '2026-08-10', machineId: 'MCH-001', machineName: '5-Axis CNC Mill #1',
    maintenanceType: 'Planned', relatedPmId: 'PM-20260810-001',
    checklist: [{ id: 'c1', text: 'Lubricate X/Y/Z axis rails', isChecked: true }, { id: 'c2', text: 'Inspect hydraulic pressure', isChecked: true }],
    problemDescription: 'Scheduled monthly lubrication', actionTaken: 'Lubricated all axis rails, hydraulic pressure OK',
    technicianName: 'Rajesh Kumar', status: 'Completed',
  },
  {
    maintenanceNo: 'MT-20260808-002', date: '2026-08-08', machineId: 'MCH-003', machineName: 'CNC Lathe #1',
    maintenanceType: 'Breakdown',
    checklist: null,
    problemDescription: 'Spindle grinding noise and vibration at 3000 RPM', actionTaken: 'Replaced spindle bearing, re-aligned chuck',
    sparesUsed: 'Bearing SKF-6205 (2 pcs)', downtimeStart: '2026-08-08T09:00:00Z', downtimeEnd: '2026-08-08T16:30:00Z', downtimeDuration: '7.5 hours',
    technicianName: 'Suresh Iyer', status: 'Completed',
  },
  {
    maintenanceNo: 'MT-20260810-003', date: '2026-08-10', machineId: 'MCH-005', machineName: 'VMC-02',
    maintenanceType: 'Planned', relatedPmId: 'PM-20260810-003',
    checklist: [{ id: 'c1', text: 'Clean chip pan', isChecked: true }, { id: 'c2', text: 'Check coolant concentration', isChecked: true }],
    problemDescription: 'Scheduled weekly service', actionTaken: 'Chip pan cleaned, coolant topped up to 8%',
    technicianName: 'Rajesh Kumar', status: 'Completed',
  },
]

async function seed() {
  await sequelize.authenticate()
  await sequelize.sync({ alter: true })

  console.log('Cleaning maintenance tables...')
  await MaintenanceDetail.destroy({ where: {}, force: true })
  await PlannedMaintenance.destroy({ where: {}, force: true })
  await MachineDetail.destroy({ where: {}, force: true })

  const machines = await MachineDetail.bulkCreate(MACHINES)
  console.log(`SEEDED - ${machines.length} machines`)

  const byId = {}
  for (const m of machines) byId[m.machineId] = m.id

  const planRows = PLANS.map((p, i) => ({
    pmId: `PM-20260810-${String(i + 1).padStart(3, '0')}`,
    machineId: byId[p.machineId],
    machineName: MACHINES.find((m) => m.machineId === p.machineId).machineName,
    maintenanceType: 'Preventive',
    frequency: p.frequency,
    frequencyValue: p.frequencyValue,
    checkpoints: p.checkpoints,
    lastDoneDate: p.lastDoneDate,
    nextDueDate: p.nextDueDate,
    responsiblePerson: 'Maintenance Team - Technician',
    status: 'Active',
  }))
  const plans = await PlannedMaintenance.bulkCreate(planRows)
  console.log(`SEEDED - ${plans.length} planned maintenance records`)

  const planByMachineFreq = {}
  const pmByPlanId = {}
  for (const p of plans) {
    planByMachineFreq[`${p.machineId}:${p.frequency}`] = p.id
    pmByPlanId[p.id] = p
  }

  const mdRows = MAINTENANCE_DETAILS.map((d) => {
    const planId = d.maintenanceType === 'Planned' ? planByMachineFreq[`${byId[d.machineId]}:${d.frequency || 'Monthly'}`] || null : null
    return {
      ...d,
      machineId: byId[d.machineId],
      plannedMaintenanceId: planId,
      relatedPmId: planId && pmByPlanId[planId] ? pmByPlanId[planId].pmId : null,
      completedAt: d.date ? new Date(`${d.date}T10:00:00`) : null,
    }
  })
  const mds = await MaintenanceDetail.bulkCreate(mdRows)
  console.log(`SEEDED - ${mds.length} maintenance detail records`)

  const lathe = await MachineDetail.findOne({ where: { machineId: 'MCH-003' } })
  if (lathe) await lathe.update({ status: 'Under Repair' })

  const counts = {
    machines: await MachineDetail.count(),
    plans: await PlannedMaintenance.count(),
    maintenanceDetails: await MaintenanceDetail.count(),
  }
  console.log('TOTALS -', counts)
  process.exit(0)
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
