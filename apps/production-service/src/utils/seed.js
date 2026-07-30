const { sequelize, RouteCard, RouteCardLine, MachineSchedule, LogEntry, FixtureDetail } = require('../models')

async function seed() {
  await sequelize.sync({ force: true })

  const routeCards = await RouteCard.bulkCreate([
    { routeCardNo: 'RC-2024-001', workOrderId: 'WO-BA-001', workOrderBatchNumber: 'WO-BA-001', partNumberName: 'BRACKET-001', revision: 'A', dateCreated: '2024-06-12', totalOperations: 3, status: 'In Progress' },
    { routeCardNo: 'RC-2024-002', workOrderId: 'WO-IS-001', workOrderBatchNumber: 'WO-IS-001', partNumberName: 'HOUSING-LV-01', revision: 'B', dateCreated: '2024-06-22', totalOperations: 4, status: 'Pending' },
    { routeCardNo: 'RC-2024-003', workOrderId: 'WO-BA-002', workOrderBatchNumber: 'WO-BA-002', partNumberName: 'FITTING-DR-02', revision: 'A', dateCreated: '2024-07-05', totalOperations: 2, status: 'Completed' },
  ])

  await RouteCardLine.bulkCreate([
    { routeCardId: routeCards[0].id, sequenceNo: 1, operationDetail: 'Rough Milling', machineAssigned: '5-Axis CNC Mill #1', setupTime: '30 min', machineTime: '15 min', status: 'Completed' },
    { routeCardId: routeCards[0].id, sequenceNo: 2, operationDetail: 'Finish Milling', machineAssigned: '5-Axis CNC Mill #2', setupTime: '20 min', machineTime: '25 min', status: 'In Progress' },
    { routeCardId: routeCards[0].id, sequenceNo: 3, operationDetail: 'Deburring', machineAssigned: 'Workbench #3', setupTime: '5 min', machineTime: '10 min', status: 'Pending' },
    { routeCardId: routeCards[1].id, sequenceNo: 1, operationDetail: 'Turning', machineAssigned: 'CNC Lathe #1', setupTime: '45 min', machineTime: '30 min', status: 'Pending' },
    { routeCardId: routeCards[1].id, sequenceNo: 2, operationDetail: 'Drilling', machineAssigned: 'Radial Drill #1', setupTime: '15 min', machineTime: '10 min', status: 'Pending' },
    { routeCardId: routeCards[2].id, sequenceNo: 1, operationDetail: 'Cutting', machineAssigned: 'Band Saw #1', setupTime: '10 min', machineTime: '5 min', status: 'Completed' },
    { routeCardId: routeCards[2].id, sequenceNo: 2, operationDetail: 'Grinding', machineAssigned: 'Surface Grinder #1', setupTime: '20 min', machineTime: '15 min', status: 'Completed' },
  ])

  await MachineSchedule.bulkCreate([
    { scheduleId: 'SCH-001', machineName: '5-Axis CNC Mill #1', workOrderBatchNumber: 'WO-BA-001', operationDetail: 'Rough Milling', scheduledDate: '2024-06-15', shift: 'Day', setupTime: '30 min', machineTime: '15 min', status: 'Completed' },
    { scheduleId: 'SCH-002', machineName: '5-Axis CNC Mill #2', workOrderBatchNumber: 'WO-BA-001', operationDetail: 'Finish Milling', scheduledDate: '2024-06-16', shift: 'Day', setupTime: '20 min', machineTime: '25 min', status: 'In Progress' },
    { scheduleId: 'SCH-003', machineName: 'CNC Lathe #1', workOrderBatchNumber: 'WO-IS-001', operationDetail: 'Turning', scheduledDate: '2024-07-01', shift: 'Night', setupTime: '45 min', machineTime: '30 min', status: 'Scheduled' },
  ])

  await LogEntry.bulkCreate([
    { logNo: 'LOG-2024-001', date: '2024-06-15', routeCardNo: 'RC-2024-001', operationDetail: 'Rough Milling', machine: '5-Axis CNC Mill #1', operatorName: 'Rajesh Kumar', startTime: '08:00', endTime: '10:30', quantityProduced: 50, quantityRejected: 2, rejectionReason: 'Surface finish out of spec', remarks: 'Adjusted feed rate' },
    { logNo: 'LOG-2024-002', date: '2024-06-16', routeCardNo: 'RC-2024-001', operationDetail: 'Rough Milling', machine: '5-Axis CNC Mill #1', operatorName: 'Rajesh Kumar', startTime: '08:00', endTime: '10:15', quantityProduced: 48, remarks: 'Second batch' },
    { logNo: 'LOG-2024-003', date: '2024-07-05', routeCardNo: 'RC-2024-003', operationDetail: 'Cutting', machine: 'Band Saw #1', operatorName: 'Suresh Patel', startTime: '09:00', endTime: '10:00', quantityProduced: 20, remarks: 'All dimensions OK' },
  ])

  await FixtureDetail.bulkCreate([
    { fixtureId: 'FIX-001', fixtureName: 'Bracket Milling Jig', linkedPartNumber: 'BRACKET-001', linkedMachine: '5-Axis CNC Mill #1', condition: 'Good', location: 'Rack A-01', lastMaintenanceDate: '2024-04-15', remarks: 'Last calibrated OK' },
    { fixtureId: 'FIX-002', fixtureName: 'Housing Turning Fixture', linkedPartNumber: 'HOUSING-LV-01', linkedMachine: 'CNC Lathe #1', condition: 'Needs Repair', location: 'Rack A-02', lastMaintenanceDate: '2024-03-10', remarks: 'Jaw wear detected' },
    { fixtureId: 'FIX-003', fixtureName: 'Inspection Gauge GO/NOGO', linkedPartNumber: 'FITTING-DR-02', linkedMachine: null, condition: 'Good', location: 'Tool Crib B-05', lastMaintenanceDate: '2024-05-20', remarks: '' },
  ])

  console.log(`Seeded ${routeCards.length} route cards, 7 route card lines, 3 machine schedules, 3 log entries, 3 fixtures`)
  process.exit(0)
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1) })