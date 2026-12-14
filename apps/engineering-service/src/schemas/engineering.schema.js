const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── PRODUCT ─────────── */

const CreateProductInput = z.object({
  productNo: z.string().min(1).openapi({ example: 'PROD-001' }),
  internalPn: z.string().nullish().openapi({ example: 'MT-PN-001' }),
  name: z.string().min(1).openapi({ example: 'Landing Gear Assembly' }),
  unit: z.string().min(1).nullish().openapi({ example: 'pcs' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  drawingNo: z.string().nullish().openapi({ example: 'DW-1001' }),
  drawingRevision: z.string().nullish().openapi({ example: 'B' }),
  processSheet: z.string().nullish().openapi({ example: 'PS-001' }),
  processSheetRevision: z.string().nullish().openapi({ example: '1' }),
  drawingFileUrl: z.string().nullish().openapi({ example: 'https://files/abc.pdf' }),
  drawingFileName: z.string().nullish().openapi({ example: 'drawing-rev-b.pdf' }),
  processSheetFileUrl: z.string().nullish().openapi({ example: 'https://files/def.pdf' }),
  processSheetFileName: z.string().nullish().openapi({ example: 'process-sheet-a.pdf' }),
  approvalStatus: z.enum(['Pending', 'Approved', 'Closed']).nullish().openapi({ example: 'Pending' }),
  status: z.enum(['Active', 'Inactive']).nullish().openapi({ example: 'Active' }),
  sourceOrderNumber: z.string().nullish().openapi({ example: 'CO-2024-001' }),
  sourceCustomer: z.string().nullish().openapi({ example: 'Acme Corp' }),
  rmWeight: z.number().nullish().openapi({ example: 10.5 }),
  finishedGoodsWeight: z.number().nullish().openapi({ example: 8.2 }),
  scrapWeight: z.number().nullish().openapi({ example: 2.07 }),
}).openapi('CreateProductInput')

const UpdateProductInput = CreateProductInput.partial().openapi('UpdateProductInput')

/* ─────────── PART ─────────── */

const CreatePartInput = z.object({
  partNo: z.string().min(1).openapi({ example: 'PART-001' }),
  name: z.string().min(1).openapi({ example: 'Bearing Housing' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  drawingNo: z.string().nullish().openapi({ example: 'DW-2001' }),
  drawingRevision: z.string().nullish().openapi({ example: 'C' }),
  make: z.array(z.string()).nullish().openapi({ example: ['Make', 'Buy'] }),
  manufacturingNo: z.array(z.string()).nullish().openapi({ example: ['MN-001', 'MN-002'] }),
  unit: z.string().min(1).openapi({ example: 'pcs' }),
}).openapi('CreatePartInput')

const UpdatePartInput = CreatePartInput.partial().openapi('UpdatePartInput')

/* ─────────── SUB ASSEMBLY ─────────── */

const SubAssemblyMaterialInput = z.object({
  partId: z.string().min(1).openapi({ example: 'PART-001' }),
  partNo: z.string().nullish().openapi({ example: 'PART-001' }),
  partName: z.string().nullish().openapi({ example: 'Bearing Housing' }),
  quantityRequired: z.number().positive().openapi({ example: 4 }),
  unit: z.string().min(1).openapi({ example: 'pcs' }),
  sequenceNo: z.coerce.number().int().nonnegative().nullish().openapi({ example: 0 }),
})

const CreateSubAssemblyInput = z.object({
  productId: z.string().min(1).openapi({ example: 'PROD-001' }),
  code: z.string().min(1).openapi({ example: '3-290-0001' }),
  name: z.string().min(1).openapi({ example: 'Mother Board' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  materials: z.array(SubAssemblyMaterialInput).min(1).openapi({ example: [{ partId: 'PART-001', quantityRequired: 1, unit: 'pcs' }] }),
}).openapi('CreateSubAssemblyInput')

const UpdateSubAssemblyInput = z.object({
  productId: z.string().min(1).nullish().openapi({ example: 'PROD-001' }),
  code: z.string().min(1).nullish().openapi({ example: '3-290-0001' }),
  name: z.string().min(1).nullish().openapi({ example: 'Mother Board' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  materials: z.array(SubAssemblyMaterialInput).min(1).nullish(),
}).openapi('UpdateSubAssemblyInput')

/* ─────────── BOM ─────────── */

const CreateBOMInput = z.object({
  productPartId: z.string().min(1).openapi({ example: 'PROD-001' }),
  productPartNo: z.string().nullish().openapi({ example: 'PROD-001' }),
  productPartType: z.string().nullish().openapi({ example: 'product' }),
  componentPartId: z.string().min(1).openapi({ example: 'PART-001' }),
  componentPartNo: z.string().nullish().openapi({ example: 'PART-001' }),
  componentPartName: z.string().nullish().openapi({ example: 'Bearing Housing' }),
  quantityRequired: z.number().positive().openapi({ example: 4 }),
  unit: z.string().nullish().openapi({ example: 'pcs' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  componentRevision: z.string().nullish().openapi({ example: 'B' }),
  subAssemblyId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  subAssemblyCode: z.string().nullish().openapi({ example: '3-290-0001' }),
  subAssemblyName: z.string().nullish().openapi({ example: 'Mother Board' }),
  subAssemblyQty: z.number().positive().nullish().openapi({ example: 1 }),
  sequenceNo: z.coerce.number().int().nonnegative().nullish().openapi({ example: 0 }),
}).openapi('CreateBOMInput')

const UpdateBOMInput = CreateBOMInput.partial().openapi('UpdateBOMInput')

/* ─────────── ENGINEERING CHANGE NOTE ─────────── */

const EngineeringChangeActionInput = z.object({
  action: z.string().min(1).openapi({ example: 'Revise drawing DW-1001 to Rev C' }),
  employeeId: z.string().min(1).openapi({ example: 'USR-001' }),
  employeeName: z.string().nullish().openapi({ example: 'Alice Johnson' }),
  employeeDepartment: z.string().nullish().openapi({ example: 'Engineering' }),
  employeeRole: z.string().nullish().openapi({ example: 'Chief Engineer' }),
  targetDate: z.string().nullish().openapi({ example: '2026-09-01' }),
  status: z.enum(['Pending', 'In Progress', 'Completed']).nullish().default('Pending').openapi({ example: 'In Progress' }),
}).openapi('EngineeringChangeActionInput')

const CreateEngineeringChangeNoteInput = z.object({
  ecnNo: z.string().min(1).openapi({ example: 'ECN-2024-001' }),
  date: z.string().nullish().openapi({ example: '2024-06-01' }),
  productId: z.string().min(1).openapi({ example: 'PROD-001' }),
  productNo: z.string().nullish().openapi({ example: 'PROD-001' }),
  name: z.string().nullish().openapi({ example: 'Landing Gear Assembly' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  ecnDetails: z.string().nullish().openapi({ example: 'Changed material from steel to titanium' }),
  approvalStatus: z.enum(['Pending', 'Approved']).nullish().openapi({ example: 'Pending' }),
  actions: z.array(EngineeringChangeActionInput).nullish().openapi({ example: [{ action: 'Revise drawing', employeeId: 'USR-001', employeeName: 'Alice Johnson', employeeRole: 'Chief Engineer' }] }),
}).openapi('CreateEngineeringChangeNoteInput')

const UpdateEngineeringChangeNoteInput = CreateEngineeringChangeNoteInput.partial().openapi('UpdateEngineeringChangeNoteInput')

const UpdateActionStatusInput = z.object({
  status: z.enum(['Pending', 'In Progress', 'Completed']).openapi({ example: 'Completed' }),
}).openapi('UpdateActionStatusInput')

/* ─────────── PROCESS DETAIL ─────────── */

const CreateProcessDetailInput = z.object({
  productId: z.string().min(1).openapi({ example: 'PROD-001' }),
  productNumber: z.string().nullish().openapi({ example: 'PROD-001' }),
  sequenceNo: z.coerce.number().int().min(1).nullish().openapi({ example: 1 }),
  operationDetail: z.string().min(1).openapi({ example: 'CNC Milling - Rough Cut' }),
  description: z.string().nullish().openapi({ example: 'Rough cut on billet' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  ncProgram: z.string().nullish().openapi({ example: 'O1001' }),
  ncProgramRevision: z.string().nullish().openapi({ example: 'Rev A' }),
  fixtureUsed: z.string().nullish().openapi({ example: 'VMC-3Jaw Chuck' }),
  fixtureIds: z.array(z.string()).nullish().openapi({ example: ['4c9f03b7-...'] }),
  toolList: z.string().nullish().openapi({ example: 'T1 - End Mill 10mm, T2 - Drill 6mm' }),
  toolIds: z.array(z.string()).nullish().openapi({ example: ['4c9f03b7-...'] }),
  machine: z.string().nullish().openapi({ example: 'VMC-02' }),
  alternateMachines: z.array(z.string()).nullish().openapi({ example: ['VMC-03', 'VMC-04'] }),
  notes: z.string().nullish().openapi({ example: 'Use coolant during finish pass' }),
  operationImages: z.array(z.string()).nullish().openapi({ example: ['/uploads/op1.jpg'] }),
  programNumber: z.string().nullish().openapi({ example: 'CNC-1001' }),
  setupTime: z.string().nullish().openapi({ example: '30 min' }),
  machineTime: z.string().nullish().openapi({ example: '15 min' }),
  isFinalInspection: z.boolean().nullish().openapi({ example: false }),
}).openapi('CreateProcessDetailInput')

const UpdateProcessDetailInput = CreateProcessDetailInput.partial().openapi('UpdateProcessDetailInput')

/* ─────────── PROCESS MACHINE MAPPING ─────────── */

const CreateProcessMachineMappingInput = z.object({
  productId: z.string().min(1).openapi({ example: 'PROD-001' }),
  productNumber: z.string().nullish().openapi({ example: 'PROD-001' }),
  operationDetail: z.string().min(1).openapi({ example: 'CNC Milling - Rough Cut' }),
  processDetailId: z.string().nullish().openapi({ example: 'PROC-001' }),
  machineName: z.string().min(1).openapi({ example: '5-Axis CNC Machine' }),
  machineId: z.string().nullish().openapi({ example: 'MCH-001' }),
  alternativeMachines: z.array(z.object({
    name: z.string(),
    id: z.string().nullish(),
  })).max(3).nullish().openapi({ example: [{ name: 'Backup CNC', id: 'MCH-002' }] }),
  revision: z.string().nullish().openapi({ example: 'A' }),
}).openapi('CreateProcessMachineMappingInput')

const UpdateProcessMachineMappingInput = CreateProcessMachineMappingInput.partial().openapi('UpdateProcessMachineMappingInput')

/* ─────────── PROJECT ─────────── */

const CreateProjectInput = z.object({
  name: z.string().trim().min(1).max(200).openapi({ example: 'GAN Power Amplifier Program' }),
  customerId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  customerName: z.string().trim().min(1).max(500).openapi({ example: 'Acme Corp' }),
  productIds: z.array(z.string().uuid()).min(1).max(100).openapi({
    example: ['550e8400-e29b-41d4-a716-446655440001'],
  }),
}).openapi('CreateProjectInput')

const UpdateProjectInput = CreateProjectInput.partial().openapi('UpdateProjectInput')

module.exports = {
  CreateProductInput, UpdateProductInput,
  CreatePartInput, UpdatePartInput,
  CreateSubAssemblyInput, UpdateSubAssemblyInput,
  CreateBOMInput, UpdateBOMInput,
  CreateEngineeringChangeNoteInput, UpdateEngineeringChangeNoteInput,
  UpdateActionStatusInput,
  CreateProcessDetailInput, UpdateProcessDetailInput,
  CreateProcessMachineMappingInput, UpdateProcessMachineMappingInput,
  CreateProjectInput, UpdateProjectInput,
}
