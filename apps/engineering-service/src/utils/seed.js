const { sequelize, Product, Part, BOM, EngineeringChangeNote, ProcessDetail, ProcessMachineMapping } = require('../models')

async function seed() {
  await sequelize.sync({ force: true })

  const products = await Product.bulkCreate([
    { productNo: 'PRD-001', name: 'Landing Gear Bracket', revision: 'A', drawingNo: 'DRG-LG-001', drawingRevision: 'A', processSheet: 'PS-LG-001', processSheetRevision: 'A' },
    { productNo: 'PRD-002', name: 'Engine Mount Assembly', revision: 'B', drawingNo: 'DRG-EM-002', drawingRevision: 'B', processSheet: 'PS-EM-002', processSheetRevision: 'A' },
    { productNo: 'PRD-003', name: 'Wing Rib Section', revision: 'A', drawingNo: 'DRG-WR-003', drawingRevision: 'A', processSheet: 'PS-WR-003', processSheetRevision: 'B' },
  ])

  const parts = await Part.bulkCreate([
    { partNo: 'PRT-001', name: 'Bracket Base Plate', revision: 'A', drawingNo: 'DRG-BP-001', drawingRevision: 'A' },
    { partNo: 'PRT-002', name: 'Mounting Flange', revision: 'A', drawingNo: 'DRG-MF-001', drawingRevision: 'A' },
    { partNo: 'PRT-003', name: 'Reinforcement Rib', revision: 'B', drawingNo: 'DRG-RR-002', drawingRevision: 'B' },
    { partNo: 'PRT-004', name: 'Fastener Bolt M8', revision: 'A', drawingNo: 'DRG-FB-008', drawingRevision: 'A' },
  ])

  await BOM.bulkCreate([
    { productPartId: 'PRD-001', productPartNo: 'PRD-001', productPartType: 'Product', componentPartId: 'PRT-001', componentPartNo: 'PRT-001', componentPartName: 'Bracket Base Plate', quantityRequired: 1, unit: 'pcs', revision: 'A' },
    { productPartId: 'PRD-001', productPartNo: 'PRD-001', productPartType: 'Product', componentPartId: 'PRT-004', componentPartNo: 'PRT-004', componentPartName: 'Fastener Bolt M8', quantityRequired: 4, unit: 'pcs', revision: 'A' },
    { productPartId: 'PRD-002', productPartNo: 'PRD-002', productPartType: 'Product', componentPartId: 'PRT-002', componentPartNo: 'PRT-002', componentPartName: 'Mounting Flange', quantityRequired: 2, unit: 'pcs', revision: 'B' },
    { productPartId: 'PRD-003', productPartNo: 'PRD-003', productPartType: 'Product', componentPartId: 'PRT-003', componentPartNo: 'PRT-003', componentPartName: 'Reinforcement Rib', quantityRequired: 3, unit: 'pcs', revision: 'A' },
  ])

  const processDetails = await ProcessDetail.bulkCreate([
    { productId: 'PRD-001', productNumber: 'PRD-001', operationDetail: 'Rough Milling', revision: 'A', programNumber: 'CNC-101', setupTime: '30 min', machineTime: '15 min' },
    { productId: 'PRD-001', productNumber: 'PRD-001', operationDetail: 'Finish Milling', revision: 'A', programNumber: 'CNC-102', setupTime: '20 min', machineTime: '25 min' },
    { productId: 'PRD-002', productNumber: 'PRD-002', operationDetail: 'Turning', revision: 'B', programNumber: 'CNC-201', setupTime: '45 min', machineTime: '30 min' },
    { productId: 'PRD-002', productNumber: 'PRD-002', operationDetail: 'Drilling', revision: 'B', programNumber: 'CNC-202', setupTime: '15 min', machineTime: '10 min' },
  ])

  await ProcessMachineMapping.bulkCreate([
    { productId: 'PRD-001', productNumber: 'PRD-001', operationDetail: 'Rough Milling', processDetailId: processDetails[0].id, machineName: '5-Axis CNC Mill #1', machineId: 'MCH-001', revision: 'A' },
    { productId: 'PRD-001', productNumber: 'PRD-001', operationDetail: 'Finish Milling', processDetailId: processDetails[1].id, machineName: '5-Axis CNC Mill #2', machineId: 'MCH-002', revision: 'A' },
    { productId: 'PRD-002', productNumber: 'PRD-002', operationDetail: 'Turning', processDetailId: processDetails[2].id, machineName: 'CNC Lathe #1', machineId: 'MCH-003', revision: 'B' },
  ])

  await EngineeringChangeNote.bulkCreate([
    { ecnNo: 'ECN-2024-001', date: '2024-05-10', productId: 'PRD-001', productNo: 'PRD-001', name: 'Landing Gear Bracket', revision: 'A', ecnDetails: 'Changed fillet radius from R3 to R5 for stress relief', partNumber: 'PRT-001' },
    { ecnNo: 'ECN-2024-002', date: '2024-06-20', productId: 'PRD-003', productNo: 'PRD-003', name: 'Wing Rib Section', revision: 'A', ecnDetails: 'Updated material spec from AL7075 to AL7050', partNumber: 'PRT-003' },
  ])

  console.log(`Seeded ${products.length} products, ${parts.length} parts, 4 BOMs, ${processDetails.length} process details, 3 machine mappings, 2 ECNs`)
  process.exit(0)
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1) })