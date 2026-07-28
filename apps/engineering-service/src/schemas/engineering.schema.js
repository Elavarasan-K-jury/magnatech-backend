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
}).openapi('CreateProductInput')

const UpdateProductInput = CreateProductInput.partial().openapi('UpdateProductInput')

/* ─────────── PART ─────────── */

const CreatePartInput = z.object({
  partNo: z.string().min(1).openapi({ example: 'PART-001' }),
  name: z.string().min(1).openapi({ example: 'Bearing Housing' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  drawingNo: z.string().optional().openapi({ example: 'DW-2001' }),
  drawingRevision: z.string().optional().openapi({ example: 'C' }),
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
}).openapi('CreateBOMInput')

const UpdateBOMInput = CreateBOMInput.partial().openapi('UpdateBOMInput')

/* ─────────── ENGINEERING CHANGE NOTE ─────────── */

const CreateEngineeringChangeNoteInput = z.object({
  ecnNo: z.string().min(1).openapi({ example: 'ECN-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-06-01' }),
  productId: z.string().min(1).openapi({ example: 'PROD-001' }),
  productNo: z.string().optional().openapi({ example: 'PROD-001' }),
  name: z.string().optional().openapi({ example: 'Landing Gear Assembly' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  ecnDetails: z.string().optional().openapi({ example: 'Changed material from steel to titanium' }),
  partNumber: z.string().optional().openapi({ example: 'PART-001' }),
}).openapi('CreateEngineeringChangeNoteInput')

const UpdateEngineeringChangeNoteInput = CreateEngineeringChangeNoteInput.partial().openapi('UpdateEngineeringChangeNoteInput')

/* ─────────── PROCESS DETAIL ─────────── */

const CreateProcessDetailInput = z.object({
  productId: z.string().min(1).openapi({ example: 'PROD-001' }),
  productNumber: z.string().optional().openapi({ example: 'PROD-001' }),
  operationDetail: z.string().min(1).openapi({ example: 'CNC Milling - Rough Cut' }),
  revision: z.string().optional().openapi({ example: 'A' }),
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
  revision: z.string().optional().openapi({ example: 'A' }),
}).openapi('CreateProcessMachineMappingInput')

const UpdateProcessMachineMappingInput = CreateProcessMachineMappingInput.partial().openapi('UpdateProcessMachineMappingInput')

module.exports = {
  CreateProductInput, UpdateProductInput,
  CreatePartInput, UpdatePartInput,
  CreateBOMInput, UpdateBOMInput,
  CreateEngineeringChangeNoteInput, UpdateEngineeringChangeNoteInput,
  CreateProcessDetailInput, UpdateProcessDetailInput,
  CreateProcessMachineMappingInput, UpdateProcessMachineMappingInput,
}
