const { sequelize, MachineDetail, PlannedMaintenance, MaintenanceDetail, SparesManagement } = require('../models')

async function seed() {
  await sequelize.sync({ force: true })

  const machines = await MachineDetail.bulkCreate([
    { machineId: 'MCH-001', machineName: '5-Axis CNC Mill #1', machineType: 'CNC Milling', makeModel: 'DMG MORI DMU 80', location: 'Building A - Shop Floor', status: 'Operational', installationDate: '2022-03-15', remarks: 'Primary production machine' },
    { machineId: 'MCH-002', machineName: '5-Axis CNC Mill #2', machineType: 'CNC Milling', makeModel: 'DMG MORI DMU 60', location: 'Building A - Shop Floor', status: 'Operational', installationDate: '2022-06-20', remarks: '' },
    { machineId: 'MCH-003', machineName: 'CNC Lathe #1', machineType: 'CNC Turning', makeModel: 'Haas ST-30', location: 'Building A - Shop Floor', status: 'Under Repair', installationDate: '2021-11-01', remarks: 'Spindle bearing replacement needed' },
    { machineId: 'MCH-004', machineName: 'Band Saw #1', machineType: 'Cutting', makeModel: 'Amada H-250', location: 'Building B - Raw Material', status: 'Operational', installationDate: '2023-01-10', remarks: '' },
  ])

  await PlannedMaintenance.bulkCreate([
    { pmId: 'PM-001', machineId: 'MCH-001', machineName: '5-Axis CNC Mill #1', maintenanceType: 'Preventive', frequency: 'Monthly', frequencyValue: 1, lastDoneDate: '2024-06-01', nextDueDate: '2024-07-01', responsiblePerson: 'Maintenance Team A', status: 'Scheduled' },
    { pmId: 'PM-002', machineId: 'MCH-002', machineName: '5-Axis CNC Mill #2', maintenanceType: 'Preventive', frequency: 'Quarterly', frequencyValue: 3, lastDoneDate: '2024-04-15', nextDueDate: '2024-07-15', responsiblePerson: 'Maintenance Team A', status: 'Scheduled' },
    { pmId: 'PM-003', machineId: 'MCH-003', machineName: 'CNC Lathe #1', maintenanceType: 'Corrective', frequency: 'As Needed', frequencyValue: null, lastDoneDate: null, nextDueDate: null, responsiblePerson: 'Maintenance Team B', status: 'Pending' },
    { pmId: 'PM-004', machineId: 'MCH-004', machineName: 'Band Saw #1', maintenanceType: 'Preventive', frequency: 'Bi-Annual', frequencyValue: 6, lastDoneDate: '2024-01-20', nextDueDate: '2024-07-20', responsiblePerson: 'Maintenance Team A', status: 'Overdue' },
  ])

  await MaintenanceDetail.bulkCreate([
    { maintenanceNo: 'MT-2024-001', date: '2024-06-10', machineId: 'MCH-001', machineName: '5-Axis CNC Mill #1', relatedPmId: 'PM-001', maintenanceType: 'Preventive', problemDescription: 'Scheduled monthly lubrication and inspection', actionTaken: 'Lubricated all axes, checked coolant levels, cleaned filters', sparesUsed: 'Coolant filter, grease cartridge', downtimeStart: new Date('2024-06-10T08:00:00'), downtimeEnd: new Date('2024-06-10T10:30:00'), downtimeDuration: '2.5 hours', technicianName: 'Amit Sharma', status: 'Completed' },
    { maintenanceNo: 'MT-2024-002', date: '2024-06-15', machineId: 'MCH-003', machineName: 'CNC Lathe #1', relatedPmId: null, maintenanceType: 'Breakdown', problemDescription: 'Excessive vibration during turning operation', actionTaken: 'Diagnosed worn spindle bearing, ordered replacement', sparesUsed: 'None (awaiting parts)', downtimeStart: new Date('2024-06-15T14:00:00'), downtimeEnd: null, downtimeDuration: 'Ongoing', technicianName: 'Vikram Singh', status: 'In Progress' },
  ])

  await SparesManagement.bulkCreate([
    { sparePartId: 'SP-001', sparePartName: 'Spindle Bearing Set', linkedMachineId: 'MCH-003', linkedMachineName: 'CNC Lathe #1', quantityInStock: 2, unit: 'pcs', reorderLevel: 3, supplierName: 'Bearing House Ltd', lastPurchaseDate: '2024-03-01', storageLocation: 'Store Room A', remarks: 'Compatible with Haas ST-30' },
    { sparePartId: 'SP-002', sparePartName: 'Coolant Filter Element', linkedMachineId: 'MCH-001', linkedMachineName: '5-Axis CNC Mill #1', quantityInStock: 15, unit: 'pcs', reorderLevel: 10, supplierName: 'FilterCorp Inc', lastPurchaseDate: '2024-05-15', storageLocation: 'Store Room B', remarks: 'Universal fit DMG MORI' },
    { sparePartId: 'SP-003', sparePartName: 'Hydraulic Oil 10L', linkedMachineId: null, linkedMachineName: null, quantityInStock: 5, unit: 'cans', reorderLevel: 3, supplierName: 'LubeTech Services', lastPurchaseDate: '2024-04-20', storageLocation: 'Store Room A', remarks: 'ISO VG 68 grade' },
  ])

  console.log(`Seeded ${machines.length} machines, 4 PM plans, 2 maintenance details, 3 spares`)
  process.exit(0)
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1) })