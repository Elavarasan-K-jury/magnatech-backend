const { sequelize, SalesCustomer, Quotation, CustomerOrder, WorkOrder, SaleInvoice } = require('../models')

async function seed() {
  await sequelize.sync({ force: true })

  const customers = await SalesCustomer.bulkCreate([
    { customerName: 'Boeing Aerospace', customerId: 'BA-001', contactPerson1: 'John Smith', phone1: '+1-206-555-0101', email1: 'john.smith@boeing.com', customerSegment: 'OEM' },
    { customerName: 'ISRO', customerId: 'IS-001', contactPerson1: 'Dr. S. Kumar', phone1: '+91-80-555-0202', email1: 'kumar@isro.gov.in', customerSegment: 'Government' },
    { customerName: 'SpaceX', customerId: 'SX-001', contactPerson1: 'Elon M', phone1: '+1-310-555-0303', email1: 'elon@spacex.com', customerSegment: 'OEM' },
    { customerName: 'DRDO', customerId: 'DR-001', contactPerson1: 'Col. R. Sharma', phone1: '+91-11-555-0404', email1: 'sharma@drdo.in', customerSegment: 'Government' },
  ])

  const quotations = await Quotation.bulkCreate([
    { quotationReference: 'QTN-2024-001', date: '2024-06-01', customerName: 'Boeing Aerospace', partNumberName: 'BRACKET-001', revision: 'A', quantity: 100, price: 2500.00, leadTime: '4 weeks', orderReceived: true },
    { quotationReference: 'QTN-2024-002', date: '2024-06-15', customerName: 'ISRO', partNumberName: 'HOUSING-LV-01', revision: 'B', quantity: 50, price: 15000.00, leadTime: '8 weeks', orderReceived: true },
    { quotationReference: 'QTN-2024-003', date: '2024-07-01', customerName: 'SpaceX', partNumberName: 'FITTING-DR-02', revision: 'A', quantity: 200, price: 1200.00, leadTime: '3 weeks', orderReceived: false },
  ])

  const orders = await CustomerOrder.bulkCreate([
    { orderNumber: 'CO-2024-001', date: '2024-06-10', customerName: 'Boeing Aerospace', partNumberName: 'BRACKET-001', revision: 'A', quantity: 100, deliveryDate: '2024-07-10' },
    { orderNumber: 'CO-2024-002', date: '2024-06-20', customerName: 'ISRO', partNumberName: 'HOUSING-LV-01', revision: 'B', quantity: 50, deliveryDate: '2024-08-20' },
  ])

  await WorkOrder.bulkCreate([
    { customerOrderId: 'CO-2024-001', customerOrderNumber: 'CO-2024-001', date: '2024-06-12', workOrderBatchNumber: 'WO-BA-001', workOrderDate: '2024-06-12', partNumberName: 'BRACKET-001', revision: 'A', quantity: 100, deliveryDate: '2024-07-10' },
    { customerOrderId: 'CO-2024-002', customerOrderNumber: 'CO-2024-002', date: '2024-06-22', workOrderBatchNumber: 'WO-IS-001', workOrderDate: '2024-06-22', partNumberName: 'HOUSING-LV-01', revision: 'B', quantity: 50, deliveryDate: '2024-08-20' },
  ])

  await SaleInvoice.bulkCreate([
    { invoiceNumber: 'INV-2024-001', date: '2024-07-15', customerName: 'Boeing Aerospace', workOrderBatchNumber: 'WO-BA-001', partNumberName: 'BRACKET-001', quantity: 100, amount: 250000.00 },
    { invoiceNumber: 'INV-2024-002', date: '2024-08-25', customerName: 'ISRO', workOrderBatchNumber: 'WO-IS-001', partNumberName: 'HOUSING-LV-01', quantity: 50, amount: 750000.00 },
  ])

  console.log(`Seeded ${customers.length} customers, ${quotations.length} quotations, ${orders.length} orders, 2 work orders, 2 invoices`)
  process.exit(0)
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1) })