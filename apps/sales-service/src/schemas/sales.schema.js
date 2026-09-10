const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

const requiredString = (example) =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().min(1)).openapi({ example })

/* ─────────── SALES CUSTOMER ─────────── */

const CreateSalesCustomerInput = z.object({
  customerName: requiredString('Acme Corp'),
  customerId: requiredString('CUST-001'),
  contactPerson1: requiredString('John Doe'),
  contactPerson2: z.string().optional().openapi({ example: 'Jane Doe' }),
  phone1: requiredString('+9988776655'),
  phone2: z.string().optional().openapi({ example: '+9988776655' }),
  email1: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().email().optional()).openapi({ example: 'john@acme.com' }),
  email2: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().email().optional()).openapi({ example: 'jane@acme.com' }),
  addressLine1: requiredString('123 Main St'),
  addressLine2: requiredString('Andheri East'),
  addressLine3: z.string().optional().openapi({ example: 'Mumbai' }),
  addressLine4: z.string().optional().openapi({ example: 'Maharashtra' }),
  gstinNo: z.string().optional().openapi({ example: '27AABCU9603R1ZN' }),
  panNo: z.string().optional().openapi({ example: 'ABCDE1234F' }),
  isCustomerActive: z.boolean().default(true).openapi({ example: true }),
  customerSegment: z.string().optional().default('Aerospace').openapi({ example: 'Aerospace' }),
}).openapi('CreateSalesCustomerInput')

const updateOptionalString = (example) =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), z.string().trim().min(1).optional()).openapi({ example })

const UpdateSalesCustomerInput = CreateSalesCustomerInput.partial()
  .extend({
    addressLine1: updateOptionalString('123 Main St'),
    addressLine2: updateOptionalString('Andheri East'),
    gstinNo: updateOptionalString('27AABCU9603R1ZN'),
  })
  .openapi('UpdateSalesCustomerInput')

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

/* ─────────── QUOTATION SAVE (header + lines) ─────────── */

const CreateQuotationLineInput = z.object({
  productNoName: requiredString('PRD-001 / iPhone'),
  revision: z.string().optional().openapi({ example: 'A' }),
  quantity: z.number().positive().optional().openapi({ example: 100 }),
  price: z.number().positive().optional().openapi({ example: 2500.00 }),
}).openapi('CreateQuotationLineInput')

const UpdateQuotationLineInput = CreateQuotationLineInput.partial().openapi('UpdateQuotationLineInput')

const CreateCustomerOrderLineInput = z.object({
  productId: z.string().optional().openapi({ example: 'PRD-001' }),
  productNoName: requiredString('PRD-001 / iPhone'),
  quantity: z.number().positive().optional().openapi({ example: 50 }),
}).openapi('CreateCustomerOrderLineInput')

const UpdateCustomerOrderLineInput = CreateCustomerOrderLineInput.partial().openapi('UpdateCustomerOrderLineInput')

const SaveQuotationInput = z.object({
  header: z.object({
    quotationReference: z.string().min(1).openapi({ example: 'QTN-2024-001' }),
    date: z.string().optional().openapi({ example: '2024-01-15' }),
    customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
    leadTime: z.string().optional().openapi({ example: '4 weeks' }),
    orderReceived: z.boolean().default(false).openapi({ example: false }),
  }),
  lines: z.array(CreateQuotationLineInput).optional(),
}).openapi('SaveQuotationInput')

const UpdateSaveQuotationInput = z.object({
  header: CreateQuotationInput.partial().optional(),
  lines: z.array(UpdateQuotationLineInput).optional(),
}).openapi('UpdateSaveQuotationInput')

/* ─────────── CUSTOMER ORDER ─────────── */

const CreateCustomerOrderInput = z.object({
  orderNumber: z.string().min(1).openapi({ example: 'CO-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-02-01' }),
  customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
  quotationReference: z.string().optional().openapi({ example: 'QTN-001' }),
  productId: z.string().optional().openapi({ example: 'PRD-001' }),
  partNumberName: z.string().optional().openapi({ example: 'PRD-001 / iPhone' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  quantity: z.number().positive().optional().openapi({ example: 50 }),
  price: z.number().positive().optional().openapi({ example: 2500 }),
  orderQuantity: z.number().positive().optional().openapi({ example: 50 }),
  agreedQuantity: z.number().positive().optional().openapi({ example: 50 }),
  agreedDate: z.string().optional().openapi({ example: '2024-02-10' }),
  deliveryDate: z.string().optional().openapi({ example: '2024-03-15' }),
  requiredDate: z.string().optional().openapi({ example: '2024-03-20' }),
}).openapi('CreateCustomerOrderInput')

const UpdateCustomerOrderInput = CreateCustomerOrderInput.partial().openapi('UpdateCustomerOrderInput')

const SaveCustomerOrderInput = z.object({
  header: z.object({
    orderNumber: z.string().min(1).openapi({ example: 'CO-2024-001' }),
    date: z.string().optional().openapi({ example: '2024-02-01' }),
    customerName: z.string().min(1).openapi({ example: 'Acme Corp' }),
    quotationReference: z.string().optional().openapi({ example: 'QTN-001' }),
    productId: z.string().optional().openapi({ example: 'PRD-001' }),
    partNumberName: z.string().optional().openapi({ example: 'PRD-001 / iPhone' }),
    revision: z.string().optional().openapi({ example: 'A' }),
    quantity: z.number().positive().optional().openapi({ example: 50 }),
    price: z.number().positive().optional().openapi({ example: 2500 }),
    orderQuantity: z.number().positive().optional().openapi({ example: 50 }),
    agreedQuantity: z.number().positive().optional().openapi({ example: 50 }),
    agreedDate: z.string().optional().openapi({ example: '2024-02-10' }),
    deliveryDate: z.string().optional().openapi({ example: '2024-03-15' }),
    requiredDate: z.string().optional().openapi({ example: '2024-03-20' }),
  }),
  lines: z.array(CreateCustomerOrderLineInput).optional(),
}).openapi('SaveCustomerOrderInput')

const UpdateSaveCustomerOrderInput = z.object({
  header: CreateCustomerOrderInput.partial().optional(),
  lines: z.array(UpdateCustomerOrderLineInput).optional(),
}).openapi('UpdateSaveCustomerOrderInput')

/* ─────────── WORK ORDER / SALE ORDER ─────────── */

const CreateWorkOrderInput = z.object({
  customerOrderId: z.string().min(1).openapi({ example: 'CO-2024-001' }),
  customerOrderNumber: z.string().optional().openapi({ example: 'CO-2024-001' }),
  productId: z.string().optional().openapi({ example: 'PRD-001' }),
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
  CreateQuotationLineInput, UpdateQuotationLineInput,
  SaveQuotationInput, UpdateSaveQuotationInput,
  CreateCustomerOrderInput, UpdateCustomerOrderInput,
  CreateCustomerOrderLineInput, UpdateCustomerOrderLineInput,
  SaveCustomerOrderInput, UpdateSaveCustomerOrderInput,
  CreateWorkOrderInput, UpdateWorkOrderInput,
  CreateSaleInvoiceInput, UpdateSaleInvoiceInput,
}
