const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── PRODUCT ─────────── */

const CreateProductInput = z.object({
  productNo: z.string().min(1).openapi({ example: 'PROD-001' }),
  name: z.string().min(1).openapi({ example: 'Landing Gear Assembly' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  drawingNo: z.string().optional().openapi({ example: 'DW-1001' }),
  drawingRevision: z.string().optional().openapi({ example: 'B' }),
  processSheet: z.string().optional().openapi({ example: 'PS-001' }),
  processSheetRevision: z.string().optional().openapi({ example: '1' }),
  drawingFileUrl: z.string().optional().openapi({ example: 'https://files/abc.pdf' }),
  drawingFileName: z.string().optional().openapi({ example: 'drawing-rev-b.pdf' }),
  processSheetFileUrl: z.string().optional().openapi({ example: 'https://files/def.pdf' }),
  processSheetFileName: z.string().optional().openapi({ example: 'process-sheet-a.pdf' }),
  approvalStatus: z.enum(['Pending', 'Approved', 'Closed']).optional().openapi({ example: 'Pending' }),
  status: z.enum(['Active', 'Inactive']).optional().openapi({ example: 'Active' }),
  sourceOrderNumber: z.string().optional().openapi({ example: 'CO-2024-001' }),
  sourceCustomer: z.string().optional().openapi({ example: 'Acme Corp' }),
}).openapi('CreateProductInput')

const UpdateProductInput = CreateProductInput.partial().openapi('UpdateProductInput')

/* ─────────── PART ─────────── */

const CreatePartInput = z.object({
  partNo: z.string().min(1).openapi({ example: 'PART-001' }),
  name: z.string().min(1).openapi({ example: 'Bearing Housing' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  drawingNo: z.string().optional().openapi({ example: 'DW-2001' }),
  drawingRevision: z.string().optional().openapi({ example: 'C' }),
  make: z.array(z.string()).optional().openapi({ example: ['Make', 'Buy'] }),
  manufacturingNo: z.array(z.string()).optional().openapi({ example: ['MN-001', 'MN-002'] }),
  rmWeight: z.number().optional().openapi({ example: 10.5 }),
  finishedGoodsWeight: z.number().optional().openapi({ example: 8.2 }),
  scrapWeight: z.number().optional().openapi({ example: 2.07 }),
}).openapi('CreatePartInput')

const UpdatePartInput = CreatePartInput.partial().openapi('UpdatePartInput')

/* ─────────── BOM ─────────── */

const CreateBOMInput = z.object({
  productPartId: z.string().min(1).openapi({ example: 'PROD-001' }),
  productPartNo: z.string().optional().openapi({ example: 'PROD-001' }),
  productPartType: z.string().optional().openapi({ example: 'product' }),
  componentPartId: z.string().min(1).openapi({ example: 'PART-001' }),
  componentPartNo: z.string().optional().openapi({ example: 'PART-001' }),
  componentPartName: z.string().optional().openapi({ example: 'Bearing Housing' }),
  quantityRequired: z.number().positive().openapi({ example: 4 }),
  unit: z.string().optional().openapi({ example: 'pcs' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  componentRevision: z.string().optional().openapi({ example: 'B' }),
}).openapi('CreateBOMInput')

const UpdateBOMInput = CreateBOMInput.partial().openapi('UpdateBOMInput')

/* ─────────── ENGINEERING CHANGE NOTE ─────────── */

const EngineeringChangeActionInput = z.object({
  action: z.string().min(1).openapi({ example: 'Revise drawing DW-1001 to Rev C' }),
  employeeId: z.string().min(1).openapi({ example: 'USR-001' }),
  employeeName: z.string().optional().openapi({ example: 'Alice Johnson' }),
  employeeDepartment: z.string().optional().openapi({ example: 'Engineering' }),
  employeeRole: z.string().optional().openapi({ example: 'Chief Engineer' }),
  targetDate: z.string().optional().openapi({ example: '2026-09-01' }),
  status: z.enum(['Pending', 'In Progress', 'Completed']).optional().default('Pending').openapi({ example: 'In Progress' }),
}).openapi('EngineeringChangeActionInput')

const CreateEngineeringChangeNoteInput = z.object({
  ecnNo: z.string().min(1).openapi({ example: 'ECN-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-06-01' }),
  productId: z.string().min(1).openapi({ example: 'PROD-001' }),
  productNo: z.string().optional().openapi({ example: 'PROD-001' }),
  name: z.string().optional().openapi({ example: 'Landing Gear Assembly' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  ecnDetails: z.string().optional().openapi({ example: 'Changed material from steel to titanium' }),
  approvalStatus: z.enum(['Pending', 'Approved']).optional().openapi({ example: 'Pending' }),
  actions: z.array(EngineeringChangeActionInput).optional().openapi({ example: [{ action: 'Revise drawing', employeeId: 'USR-001', employeeName: 'Alice Johnson', employeeRole: 'Chief Engineer' }] }),
}).openapi('CreateEngineeringChangeNoteInput')

const UpdateEngineeringChangeNoteInput = CreateEngineeringChangeNoteInput.partial().openapi('UpdateEngineeringChangeNoteInput')

const UpdateActionStatusInput = z.object({
  status: z.enum(['Pending', 'In Progress', 'Completed']).openapi({ example: 'Completed' }),
}).openapi('UpdateActionStatusInput')

/* ─────────── PROCESS DETAIL ─────────── */

const CreateProcessDetailInput = z.object({
  productId: z.string().min(1).openapi({ example: 'PROD-001' }),
  productNumber: z.string().optional().openapi({ example: 'PROD-001' }),
  operationDetail: z.string().min(1).openapi({ example: 'CNC Milling - Rough Cut' }),
  description: z.string().optional().openapi({ example: 'Rough cut on billet' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  ncProgram: z.string().optional().openapi({ example: 'O1001' }),
  fixtureUsed: z.string().optional().openapi({ example: 'VMC-3Jaw Chuck' }),
  fixtureIds: z.array(z.string()).optional().openapi({ example: ['4c9f03b7-...'] }),
  toolList: z.string().optional().openapi({ example: 'T1 - End Mill 10mm, T2 - Drill 6mm' }),
  toolIds: z.array(z.string()).optional().openapi({ example: ['4c9f03b7-...'] }),
  machine: z.string().optional().openapi({ example: 'VMC-02' }),
  alternateMachines: z.array(z.string()).optional().openapi({ example: ['VMC-03', 'VMC-04'] }),
  notes: z.string().optional().openapi({ example: 'Use coolant during finish pass' }),
  operationImages: z.array(z.string()).optional().openapi({ example: ['/uploads/op1.jpg'] }),
  programNumber: z.string().optional().openapi({ example: 'CNC-1001' }),
  setupTime: z.string().optional().openapi({ example: '30 min' }),
  machineTime: z.string().optional().openapi({ example: '15 min' }),
}).openapi('CreateProcessDetailInput')

const UpdateProcessDetailInput = CreateProcessDetailInput.partial().openapi('UpdateProcessDetailInput')

/* ─────────── PROCESS MACHINE MAPPING ─────────── */

const CreateProcessMachineMappingInput = z.object({
  productId: z.string().min(1).openapi({ example: 'PROD-001' }),
  productNumber: z.string().optional().openapi({ example: 'PROD-001' }),
  operationDetail: z.string().min(1).openapi({ example: 'CNC Milling - Rough Cut' }),
  processDetailId: z.string().optional().openapi({ example: 'PROC-001' }),
  machineName: z.string().min(1).openapi({ example: '5-Axis CNC Machine' }),
  machineId: z.string().optional().openapi({ example: 'MCH-001' }),
  alternativeMachines: z.array(z.object({
    name: z.string(),
    id: z.string().optional(),
  })).max(3).optional().openapi({ example: [{ name: 'Backup CNC', id: 'MCH-002' }] }),
  revision: z.string().optional().openapi({ example: 'A' }),
}).openapi('CreateProcessMachineMappingInput')

const UpdateProcessMachineMappingInput = CreateProcessMachineMappingInput.partial().openapi('UpdateProcessMachineMappingInput')

module.exports = {
  CreateProductInput, UpdateProductInput,
  CreatePartInput, UpdatePartInput,
  CreateBOMInput, UpdateBOMInput,
  CreateEngineeringChangeNoteInput, UpdateEngineeringChangeNoteInput,
  UpdateActionStatusInput,
  CreateProcessDetailInput, UpdateProcessDetailInput,
  CreateProcessMachineMappingInput, UpdateProcessMachineMappingInput,
}
