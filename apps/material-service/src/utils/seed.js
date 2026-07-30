const { sequelize, Customer, Supplier, OrderRegister, PurchaseOrder, PurchaseOrderLine, PurchaseOrderTerm, PurchaseOrderTermSelection, MaterialInward, MaterialInwardLine, Batch, BatchEvent, DeliveryChallan, DeliveryChallanLine, StockRegister, MaterialIssue, RejectionReturn } = require('../models')

async function seed() {
  await sequelize.sync({ force: true })

  const customers = await Customer.bulkCreate([
    { name: 'Boeing Aerospace', code: 'CUST-001', contactPerson: 'John Smith', email: 'john.smith@boeing.com', phone: '+1-206-555-0101', address: '100 Boeing Way, Seattle, WA', taxId: 'TX-BA-001', isActive: true },
    { name: 'ISRO', code: 'CUST-002', contactPerson: 'Dr. S. Kumar', email: 'kumar@isro.gov.in', phone: '+91-80-555-0202', address: 'ISRO HQ, Bangalore, India', taxId: 'TX-IS-001', isActive: true },
    { name: 'SpaceX', code: 'CUST-003', contactPerson: 'Gwynne S.', email: 'gwynne@spacex.com', phone: '+1-310-555-0303', address: '1 Rocket Road, Hawthorne, CA', taxId: 'TX-SX-001', isActive: true },
  ])

  const suppliers = await Supplier.bulkCreate([
    { name: 'Alcoa Aerospace', code: 'SUPP-001', contactPerson: 'Mike Johnson', email: 'mike.j@alcoa.com', phone: '+1-412-555-0404', address: '201 Alcoa Center, Pittsburgh, PA', taxId: 'TX-AL-001', isActive: true },
    { name: 'Titanium Alloys Inc', code: 'SUPP-002', contactPerson: 'Sarah Lee', email: 'sarah.lee@tialloy.com', phone: '+1-213-555-0505', address: '50 Alloy Drive, Los Angeles, CA', taxId: 'TX-TI-001', isActive: true },
    { name: 'Precision Fasteners Co', code: 'SUPP-003', contactPerson: 'Raj Patel', email: 'raj@precisionfast.com', phone: '+91-22-555-0606', address: 'MIDC Industrial Area, Mumbai, India', taxId: 'TX-PF-001', isActive: true },
  ])

  await OrderRegister.bulkCreate([
    { orderNumber: 'ORD-2024-001', customerId: customers[0].id, contractRef: 'BA-CON-2024-001', description: 'Landing Gear Bracket Assembly', quantity: 100, unit: 'pcs', expectedDate: '2024-08-15', status: 'in_progress', notes: 'Priority order' },
    { orderNumber: 'ORD-2024-002', customerId: customers[1].id, contractRef: 'IS-CON-2024-002', description: 'Launch Vehicle Housing', quantity: 50, unit: 'pcs', expectedDate: '2024-09-30', status: 'pending', notes: 'High precision required' },
    { orderNumber: 'ORD-2024-003', customerId: customers[2].id, contractRef: 'SX-CON-2024-003', description: 'Dragon Capsule Fitting', quantity: 200, unit: 'pcs', expectedDate: '2024-10-15', status: 'draft', notes: '' },
  ])

  const terms = await PurchaseOrderTerm.bulkCreate([
    { text: 'Payment within 30 days of invoice', isDefault: true, isActive: true },
    { text: 'Material certification required with each delivery', isDefault: true, isActive: true },
    { text: 'Inspection at supplier premises before dispatch', isDefault: false, isActive: true },
  ])

  const pos = await PurchaseOrder.bulkCreate([
    { poNumber: 'PO-2024-001', supplierId: suppliers[0].id, poDate: '2024-05-01', supplierReference: 'AL-QUOT-001', currency: 'USD', notes: 'Aluminum 7075 plates', requiredDate: '2024-06-15', notLaterDate: '2024-06-30', status: 'approved', revision: 1 },
    { poNumber: 'PO-2024-002', supplierId: suppliers[1].id, poDate: '2024-05-15', supplierReference: 'TI-QUOT-002', currency: 'USD', notes: 'Ti-6Al-4V rods', requiredDate: '2024-07-01', notLaterDate: '2024-07-15', status: 'draft', revision: 1 },
    { poNumber: 'PO-2024-003', supplierId: suppliers[2].id, poDate: '2024-06-01', supplierReference: 'PF-QUOT-003', currency: 'INR', notes: 'M8 fasteners bulk order', requiredDate: '2024-07-15', notLaterDate: '2024-07-30', status: 'amendment', revision: 2 },
  ])

  await PurchaseOrderLine.bulkCreate([
    { purchaseOrderId: pos[0].id, description: 'AL7075 Plate 12mm x 1200mm x 2400mm', quantity: 10, unitPrice: 450.00, discount: 0 },
    { purchaseOrderId: pos[0].id, description: 'AL7075 Plate 6mm x 1200mm x 2400mm', quantity: 5, unitPrice: 280.00, discount: 0 },
    { purchaseOrderId: pos[1].id, description: 'Ti-6Al-4V Rod 50mm dia x 3000mm', quantity: 20, unitPrice: 320.00, discount: 5 },
    { purchaseOrderId: pos[2].id, description: 'M8 x 1.25 Hex Bolt Grade 8.8', quantity: 1000, unitPrice: 2.50, discount: 10 },
  ])

  await PurchaseOrderTermSelection.bulkCreate([
    { purchaseOrderId: pos[0].id, termId: terms[0].id, isChecked: true },
    { purchaseOrderId: pos[0].id, termId: terms[1].id, isChecked: true },
    { purchaseOrderId: pos[1].id, termId: terms[0].id, isChecked: true },
  ])

  const inwards = await MaterialInward.bulkCreate([
    { challanNo: 'MI-2024-001', challanDate: '2024-06-10', customerId: customers[0].id, materialType: 'Aluminum Plate', exciseChallanNo: 'EXC-001', notes: 'First delivery against PO-001' },
    { challanNo: 'MI-2024-002', challanDate: '2024-06-25', customerId: customers[1].id, materialType: 'Titanium Rod', notes: 'Partial delivery' },
  ])

  const inwardLines = await MaterialInwardLine.bulkCreate([
    { materialInwardId: inwards[0].id, materialCode: 'AL-7075-12MM', quantity: 6, storageRackNo: 'RACK-A-01', rmPricePerPiece: 450.00, heatCode: 'HT-2405-01' },
    { materialInwardId: inwards[0].id, materialCode: 'AL-7075-6MM', quantity: 3, storageRackNo: 'RACK-A-02', rmPricePerPiece: 280.00, heatCode: 'HT-2405-02' },
    { materialInwardId: inwards[1].id, materialCode: 'TI-6AL4V-50MM', quantity: 10, storageRackNo: 'RACK-B-01', rmPricePerPiece: 320.00, heatCode: 'HT-2405-03' },
  ])

  const batches = await Batch.bulkCreate([
    { batchNumber: 'BATCH-001', materialInwardLineId: inwardLines[0].id, description: 'AL7075 Plate Batch 1', quantity: 6, unit: 'pcs', alloyType: 'AL7075', heatNumber: 'HT-2405-01', status: 'open' },
    { batchNumber: 'BATCH-002', materialInwardLineId: inwardLines[2].id, description: 'Ti-6Al-4V Rod Batch 1', quantity: 10, unit: 'pcs', alloyType: 'Ti-6Al-4V', heatNumber: 'HT-2405-03', status: 'open' },
  ])

  await BatchEvent.bulkCreate([
    { batchId: batches[0].id, eventType: 'Created', description: 'Batch created from MI-2024-001', metadata: { userId: 'seed', timestamp: new Date().toISOString() } },
    { batchId: batches[1].id, eventType: 'Created', description: 'Batch created from MI-2024-002', metadata: { userId: 'seed', timestamp: new Date().toISOString() } },
  ])

  const challans = await DeliveryChallan.bulkCreate([
    { dcNumber: 'DC-2024-001', direction: 'outward', customerId: customers[0].id, supplierId: null, dcDate: '2024-07-10', dcType: 'Finished Goods', modeOfDispatch: 'Road Transport', customerReference: 'BA-REF-001', status: 'open' },
    { dcNumber: 'DC-2024-002', direction: 'inward', customerId: null, supplierId: suppliers[0].id, dcDate: '2024-06-10', dcType: 'Raw Material', modeOfDispatch: 'Supplier Transport', customerReference: null, status: 'closed' },
  ])

  await DeliveryChallanLine.bulkCreate([
    { deliveryChallanId: challans[0].id, sourceChallanLineId: null, description: 'BRACKET-001 Finished Goods', quantity: 100, remarks: 'Dispatch for order ORD-2024-001' },
    { deliveryChallanId: challans[1].id, sourceChallanLineId: inwardLines[0].id, description: 'AL7075 Plate Inward', quantity: 6, remarks: 'Stock transfer' },
  ])

  await StockRegister.bulkCreate([
    { partNumber: 'AL-7075-12MM', description: 'Aluminum 7075 Plate 12mm', unit: 'pcs', locationBin: 'RACK-A-01', currentStock: 6, reorderLevel: 2, lastUpdated: new Date() },
    { partNumber: 'AL-7075-6MM', description: 'Aluminum 7075 Plate 6mm', unit: 'pcs', locationBin: 'RACK-A-02', currentStock: 3, reorderLevel: 2, lastUpdated: new Date() },
    { partNumber: 'TI-6AL4V-50MM', description: 'Titanium 6Al-4V Rod 50mm', unit: 'pcs', locationBin: 'RACK-B-01', currentStock: 10, reorderLevel: 3, lastUpdated: new Date() },
    { partNumber: 'BRACKET-001', description: 'Landing Gear Bracket', unit: 'pcs', locationBin: 'FG-RACK-01', currentStock: 50, reorderLevel: 10, lastUpdated: new Date() },
  ])

  await MaterialIssue.bulkCreate([
    { issueNo: 'MI-ISSUE-001', date: '2024-06-15', partNumber: 'AL-7075-12MM', description: 'Aluminum Plate for Bracket Production', quantityIssued: 4, issuedTo: 'Shop Floor - CNC Section', remarks: 'Against WO-BA-001' },
    { issueNo: 'MI-ISSUE-002', date: '2024-06-20', partNumber: 'TI-6AL4V-50MM', description: 'Titanium Rod for Housing Production', quantityIssued: 5, issuedTo: 'Shop Floor - Lathe Section', remarks: 'Against WO-IS-001' },
  ])

  await RejectionReturn.bulkCreate([
    { rejectionNo: 'RR-2024-001', date: '2024-06-12', supplierName: 'Alcoa Aerospace', partNumber: 'AL-7075-12MM', quantityRejected: 1, reason: 'Surface corrosion spots observed', returnStatus: 'returned' },
    { rejectionNo: 'RR-2024-002', date: '2024-07-05', supplierName: 'Precision Fasteners Co', partNumber: 'M8 BOLT', quantityRejected: 50, reason: 'Thread gauge failure', returnStatus: 'pending' },
  ])

  console.log(`Seeded ${customers.length} customers, ${suppliers.length} suppliers, 3 order registers, 3 POs, 4 PO lines, 3 terms, 2 inwards, 3 inward lines, 2 batches, 2 challans, 2 DC lines, 4 stock items, 2 material issues, 2 rejection returns`)
  process.exit(0)
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1) })