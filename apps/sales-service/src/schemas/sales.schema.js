const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── SALES CUSTOMER ─────────── */

const CreateSalesCustomerInput = z.object({
  customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
  customerId: z.string().min(1).openapi({ example: 'CUST-001' }),
  contactPerson1: z.string().min(1).openapi({ example: 'John Doe' }),
  contactPerson2: z.string().optional().openapi({ example: 'Jane Doe' }),
  phone1: z.string().min(1).openapi({ example: '+91-9876543210' }),
  phone2: z.string().optional().openapi({ example: '+91-9876543211' }),
  email1: z.string().email().optional().openapi({ example: 'john@acme.com' }),
  email2: z.string().email().optional().openapi({ example: 'jane@acme.com' }),
  addressLine1: z.string().optional().openapi({ example: '123 Main St' }),
  addressLine2: z.string().optional().openapi({ example: 'Andheri East' }),
  addressLine3: z.string().optional().openapi({ example: 'Mumbai' }),
  addressLine4: z.string().optional().openapi({ example: 'Maharashtra' }),
  gstinNo: z.string().optional().openapi({ example: '27AABCU9603R1ZN' }),
  panNo: z.string().optional().openapi({ example: 'ABCDE1234F' }),
  isCustomerActive: z.boolean().default(true).openapi({ example: true }),
  customerSegment: z.string().min(1).openapi({ example: 'OEM' }),
}).openapi('CreateSalesCustomerInput')

const UpdateSalesCustomerInput = CreateSalesCustomerInput.partial().openapi('UpdateSalesCustomerInput')

/* ─────────── QUOTATION ─────────── */

const CreateQuotationInput = z.object({
  quotationReference: z.string().min(1).openapi({ example: 'QTN-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-01-15' }),
  customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
  partNumberName: z.string().optional().openapi({ example: 'PN-1001 / Bearing' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  quantity: z.number().positive().optional().openapi({ example: 100 }),
  price: z.number().positive().optional().openapi({ example: 2500.00 }),
  leadTime: z.string().optional().openapi({ example: '4 weeks' }),
  orderReceived: z.boolean().default(false).openapi({ example: false }),
}).openapi('CreateQuotationInput')

const UpdateQuotationInput = CreateQuotationInput.partial().openapi('UpdateQuotationInput')

/* ─────────── CUSTOMER ORDER ─────────── */

const CreateCustomerOrderInput = z.object({
  orderNumber: z.string().min(1).openapi({ example: 'CO-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-02-01' }),
  customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
  partNumberName: z.string().optional().openapi({ example: 'PN-1001 / Bearing' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  quantity: z.number().positive().optional().openapi({ example: 50 }),
  deliveryDate: z.string().optional().openapi({ example: '2024-03-15' }),
  invoiceNo: z.string().optional().openapi({ example: 'INV-001' }),
  dispatchedQuantity: z.number().positive().optional().openapi({ example: 25 }),
  dispatchDate: z.string().optional().openapi({ example: '2024-02-20' }),
}).openapi('CreateCustomerOrderInput')

const UpdateCustomerOrderInput = CreateCustomerOrderInput.partial().openapi('UpdateCustomerOrderInput')

/* ─────────── WORK ORDER / SALE ORDER ─────────── */

const CreateWorkOrderInput = z.object({
  customerOrderId: z.string().min(1).openapi({ example: 'CO-2024-001' }),
  customerOrderNumber: z.string().optional().openapi({ example: 'CO-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-02-05' }),
  workOrderBatchNumber: z.string().min(1).openapi({ example: 'WO-2024-001' }),
  workOrderDate: z.string().optional().openapi({ example: '2024-02-05' }),
  partNumberName: z.string().optional().openapi({ example: 'PN-1001 / Bearing' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  quantity: z.number().positive().optional().openapi({ example: 50 }),
  deliveryDate: z.string().optional().openapi({ example: '2024-03-15' }),
}).openapi('CreateWorkOrderInput')

const UpdateWorkOrderInput = CreateWorkOrderInput.partial().openapi('UpdateWorkOrderInput')

/* ─────────── SALE INVOICE ─────────── */

const CreateSaleInvoiceInput = z.object({
  invoiceNumber: z.string().min(1).openapi({ example: 'SI-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-03-01' }),
  customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
  workOrderBatchNumber: z.string().optional().openapi({ example: 'WO-2024-001' }),
  partNumberName: z.string().optional().openapi({ example: 'PN-1001 / Bearing' }),
  quantity: z.number().positive().optional().openapi({ example: 50 }),
  amount: z.number().positive().optional().openapi({ example: 125000.00 }),
}).openapi('CreateSaleInvoiceInput')

const UpdateSaleInvoiceInput = CreateSaleInvoiceInput.partial().openapi('UpdateSaleInvoiceInput')

module.exports = {
  CreateSalesCustomerInput, UpdateSalesCustomerInput,
  CreateQuotationInput, UpdateQuotationInput,
  CreateCustomerOrderInput, UpdateCustomerOrderInput,
  CreateWorkOrderInput, UpdateWorkOrderInput,
  CreateSaleInvoiceInput, UpdateSaleInvoiceInput,
}
