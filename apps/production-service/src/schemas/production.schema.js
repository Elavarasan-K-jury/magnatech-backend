const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

const numericField = z.preprocess(
  (v) => (typeof v === 'string' ? (v.trim() === '' ? undefined : Number(v)) : v),
  z.number().nullish()
)

/* ─────────── ROUTE CARD ─────────── */

const CreateRouteCardInput = z.object({
  routeCardNo: z.string().min(1).openapi({ example: 'RC-001' }),
  workOrderId: z.string().min(1).openapi({ example: 'WO-001' }),
  batchId: z.string().nullish().openapi({ example: '4c9f03b7-...' }),
  productId: z.string().nullish().openapi({ example: 'PRD-001' }),
  workOrderBatchNumber: z.string().nullish().openapi({ example: 'BATCH-001' }),
  partNumberName: z.string().nullish().openapi({ example: 'PN-1001 / Bearing' }),
  unit: z.string().nullish().openapi({ example: 'pcs' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  dateCreated: z.string().nullish().openapi({ example: '2024-03-01' }),
  totalOperations: z.number().int().default(0).openapi({ example: 5 }),
  status: z.string().default('Pending').openapi({ example: 'In Progress' }),
}).openapi('CreateRouteCardInput')

const UpdateRouteCardInput = CreateRouteCardInput.partial().openapi('UpdateRouteCardInput')

/* ─────────── ROUTE CARD LINE ─────────── */

const CreateRouteCardLineInput = z.object({
  routeCardId: z.string().uuid(),
  id: z.string().uuid().nullish().openapi({ example: '4c9f03b7-...' }),
  sequenceNo: z.number().int().openapi({ example: 1 }),
  operationDetail: z.string().nullish().openapi({ example: 'CNC Turning' }),
  description: z.string().nullish().openapi({ example: 'Rough cut on billet' }),
  fixtureUsed: z.string().nullish().openapi({ example: 'VMC-3Jaw Chuck' }),
  toolList: z.string().nullish().openapi({ example: 'T01 - Face Mill, T02 - Drill' }),
  machineAssigned: z.string().nullish().openapi({ example: 'CNC-01' }),
  alternateMachines: z.array(z.string()).nullish().openapi({ example: ['CNC-02', 'CNC-03'] }),
  toolIds: z.array(z.string()).nullish().openapi({ example: ['4c9f03b7-...'] }),
  fixtureIds: z.array(z.string()).nullish().openapi({ example: ['4c9f03b7-...'] }),
  setupTime: z.string().nullish().openapi({ example: '00:30:00' }),
  machineTime: z.string().nullish().openapi({ example: '02:00:00' }),
  ncProgram: z.string().nullish().openapi({ example: 'O1001 (G54 G90 ...)' }),
  operationImages: z.array(z.string()).nullish().openapi({ example: ['/uploads/abc.jpg'] }),
  acceptedQty: numericField.openapi({ example: 100 }),
  rejectedQty: numericField.openapi({ example: 2 }),
  rejectionRemarks: z.string().nullish().openapi({ example: 'Surface defect' }),
  nonConformingQty: numericField.openapi({ example: 5 }),
  nonConformingRemarks: z.string().nullish().openapi({ example: 'Dimensional variation' }),
  status: z.string().default('Pending').openapi({ example: 'Completed' }),
  isFinalInspection: z.boolean().nullish().openapi({ example: false }),
}).openapi('CreateRouteCardLineInput')

const UpdateRouteCardLineInput = CreateRouteCardLineInput.partial().openapi('UpdateRouteCardLineInput')

/* ─────────── ROUTE CARD SAVE (header + lines) ─────────── */

const SaveRouteCardInput = z.object({
  header: CreateRouteCardInput.partial().openapi({ example: { routeCardNo: 'RC-001' } }),
  lines: z.array(CreateRouteCardLineInput.omit({ routeCardId: true })).nullish().openapi({ example: [{ sequenceNo: 1, operationDetail: 'CNC Turning' }] }),
}).openapi('SaveRouteCardInput')

const UpdateSaveRouteCardInput = z.object({
  header: CreateRouteCardInput.partial().nullish().openapi({ example: { status: 'In Progress' } }),
  lines: z.array(CreateRouteCardLineInput.omit({ routeCardId: true })).nullish().openapi({ example: [{ sequenceNo: 1, operationDetail: 'CNC Turning' }] }),
}).openapi('UpdateSaveRouteCardInput')

/* ─────────── MACHINE SCHEDULE ─────────── */

const CreateMachineScheduleInput = z.object({
  scheduleId: z.string().min(1).openapi({ example: 'SCH-2024-001' }),
  machineName: z.string().min(1).openapi({ example: 'CNC Machine 01' }),
  workOrderBatchNumber: z.string().nullish().openapi({ example: 'BATCH-001' }),
  operationDetail: z.string().nullish().openapi({ example: 'CNC Turning' }),
  assignedUserId: z.string().uuid().nullish().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  assignedUserName: z.string().max(500).nullish().openapi({ example: 'John Smith' }),
  scheduledDate: z.string().nullish().openapi({ example: '2024-03-15' }),
  shift: z.string().nullish().openapi({ example: '1st Shift' }),
  setupTime: z.string().nullish().openapi({ example: '00:30:00' }),
  machineTime: z.string().nullish().openapi({ example: '08:00:00' }),
  quantity: z.number().int().positive().nullish().openapi({ example: 100 }),
  status: z.string().default('Scheduled').openapi({ example: 'In Progress' }),
}).openapi('CreateMachineScheduleInput')

const UpdateMachineScheduleInput = CreateMachineScheduleInput.partial().openapi('UpdateMachineScheduleInput')

/* ─────────── LOG ENTRY ─────────── */

const CreateLogEntryInput = z.object({
  logNo: z.string().nullish().openapi({ example: 'LOG-20260315-001' }),
  date: z.string().nullish().openapi({ example: '2024-03-15' }),
  endDate: z.string().nullish().openapi({ example: '2024-03-16' }),
  routeCardNo: z.string().min(1).openapi({ example: 'RC-2024-001' }),
  operationDetail: z.string().nullish().openapi({ example: 'CNC Turning' }),
  machine: z.string().nullish().openapi({ example: 'CNC-01' }),
  operatorName: z.string().min(1).openapi({ example: 'John Smith' }),
  startTime: z.string().nullish().openapi({ example: '08:00' }),
  endTime: z.string().nullish().openapi({ example: '16:00' }),
  quantityProduced: z.number().int().positive().openapi({ example: 50 }),
  quantityRejected: z.number().int().nonnegative().nullish().openapi({ example: 2 }),
  rejectionReason: z.string().nullish().openapi({ example: 'Surface defect' }),
  remarks: z.string().nullish().openapi({ example: 'Completed ahead of schedule' }),
  acceptedQty: z.number().int().nonnegative().nullish().openapi({ example: 48 }),
  qaBy: z.string().nullish().openapi({ example: 'QA Inspector' }),
  qaAt: z.string().nullish().openapi({ example: '2024-03-16T10:00:00.000Z' }),
}).openapi('CreateLogEntryInput')

const UpdateLogEntryInput = CreateLogEntryInput.partial().openapi('UpdateLogEntryInput')

/* ─────────── FIXTURE DETAIL ─────────── */

const CreateFixtureDetailInput = z.object({
  fixtureId: z.string().min(1).openapi({ example: 'FIX-001' }),
  fixtureName: z.string().min(1).openapi({ example: 'Jig Plate A' }),
  linkedPartNumber: z.string().nullish().openapi({ example: 'PN-1001' }),
  linkedMachine: z.string().nullish().openapi({ example: 'CNC-01' }),
  condition: z.string().default('Good').openapi({ example: 'Needs Repair' }),
  location: z.string().nullish().openapi({ example: 'Tool Rack A3' }),
  lastMaintenanceDate: z.string().nullish().openapi({ example: '2024-02-15' }),
  remarks: z.string().nullish().openapi({ example: 'Inspect before next use' }),
}).openapi('CreateFixtureDetailInput')

const UpdateFixtureDetailInput = CreateFixtureDetailInput.partial().openapi('UpdateFixtureDetailInput')

/* ─────────── BATCH ─────────── */

const CreateBatchInput = z.object({
  workOrderId: z.string().nullish().openapi({ example: '4c9f03b7-...' }),
  productId: z.string().min(1).openapi({ example: 'PRD-001' }),
  productNo: z.string().nullish().openapi({ example: 'PRD-001' }),
  productName: z.string().nullish().openapi({ example: 'Landing Gear Bracket' }),
  unit: z.string().nullish().openapi({ example: 'pcs' }),
  batchNumber: z.string().min(1).openapi({ example: 'BT-25-0001' }),
  seriesPrefix: z.string().nullish().openapi({ example: 'BT-25' }),
  seriesStart: z.string().nullish().openapi({ example: '0001' }),
  seriesEnd: z.string().nullish().openapi({ example: '0050' }),
  challanNumber: z.string().nullish().openapi({ example: 'CHN-2026-001' }),
  challanQuantity: z.string().nullish().openapi({ example: '250' }),
  batchQuantity: z.string().nullish().openapi({ example: '500' }),
  heatCode: z.string().nullish().openapi({ example: 'HT-8842-A' }),
  committedDate: z.string().nullish().openapi({ example: '2026-08-30' }),
  processId: z.string().nullish().openapi({ example: '8eec828d-aca8-4e4b-9fd6-b1ac6a0b71c3' }),
  processName: z.string().nullish().openapi({ example: 'Rough Milling' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
}).openapi('CreateBatchInput')

const UpdateBatchInput = CreateBatchInput.partial().openapi('UpdateBatchInput')

/* ─────────── TOOL ─────────── */

const CreateToolInput = z.object({
  partNumber: z.string().min(1).openapi({ example: 'T01-EM-10MM' }),
  description: z.string().nullish().openapi({ example: 'End Mill 10mm 4-flute' }),
  preferredHolder: z.string().nullish().openapi({ example: 'BT40 ER32' }),
  operation: z.string().nullish().openapi({ example: 'CNC Milling' }),
  overhang: z.string().nullish().openapi({ example: '35mm' }),
  cuttingMinutes: z.string().nullish().openapi({ example: '120' }),
  toolLife: z.string().nullish().openapi({ example: '500 mins' }),
  images: z.array(z.string()).nullish().openapi({ example: ['/uploads/abc.jpg'] }),
}).openapi('CreateToolInput')

const UpdateToolInput = CreateToolInput.partial().openapi('UpdateToolInput')

module.exports = {
  CreateRouteCardInput, UpdateRouteCardInput,
  CreateRouteCardLineInput, UpdateRouteCardLineInput,
  SaveRouteCardInput, UpdateSaveRouteCardInput,
  CreateMachineScheduleInput, UpdateMachineScheduleInput,
  CreateLogEntryInput, UpdateLogEntryInput,
  CreateFixtureDetailInput, UpdateFixtureDetailInput,
  CreateBatchInput, UpdateBatchInput,
  CreateToolInput, UpdateToolInput,
}
