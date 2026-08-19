const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

const numericField = z.preprocess(
  (v) => (typeof v === 'string' ? (v.trim() === '' ? undefined : Number(v)) : v),
  z.number().nullable().optional()
)

/* ─────────── ROUTE CARD ─────────── */

const CreateRouteCardInput = z.object({
  routeCardNo: z.string().min(1).openapi({ example: 'RC-001' }),
  workOrderId: z.string().min(1).openapi({ example: 'WO-001' }),
  batchId: z.string().optional().openapi({ example: '4c9f03b7-...' }),
  productId: z.string().optional().openapi({ example: 'PRD-001' }),
  workOrderBatchNumber: z.string().optional().openapi({ example: 'BATCH-001' }),
  partNumberName: z.string().optional().openapi({ example: 'PN-1001 / Bearing' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  dateCreated: z.string().optional().openapi({ example: '2024-03-01' }),
  totalOperations: z.number().int().default(0).openapi({ example: 5 }),
  status: z.string().default('Pending').openapi({ example: 'In Progress' }),
}).openapi('CreateRouteCardInput')

const UpdateRouteCardInput = CreateRouteCardInput.partial().openapi('UpdateRouteCardInput')

/* ─────────── ROUTE CARD LINE ─────────── */

const CreateRouteCardLineInput = z.object({
  routeCardId: z.string().uuid(),
  id: z.string().uuid().optional().openapi({ example: '4c9f03b7-...' }),
  sequenceNo: z.number().int().openapi({ example: 1 }),
  operationDetail: z.string().optional().openapi({ example: 'CNC Turning' }),
  description: z.string().optional().openapi({ example: 'Rough cut on billet' }),
  fixtureUsed: z.string().optional().openapi({ example: 'VMC-3Jaw Chuck' }),
  toolList: z.string().optional().openapi({ example: 'T01 - Face Mill, T02 - Drill' }),
  machineAssigned: z.string().optional().openapi({ example: 'CNC-01' }),
  alternateMachines: z.array(z.string()).optional().openapi({ example: ['CNC-02', 'CNC-03'] }),
  toolIds: z.array(z.string()).optional().openapi({ example: ['4c9f03b7-...'] }),
  fixtureIds: z.array(z.string()).optional().openapi({ example: ['4c9f03b7-...'] }),
  setupTime: z.string().optional().openapi({ example: '00:30:00' }),
  machineTime: z.string().optional().openapi({ example: '02:00:00' }),
  ncProgram: z.string().optional().openapi({ example: 'O1001 (G54 G90 ...)' }),
  operationImages: z.array(z.string()).optional().openapi({ example: ['/uploads/abc.jpg'] }),
  acceptedQty: numericField.openapi({ example: 100 }),
  rejectedQty: numericField.openapi({ example: 2 }),
  rejectionRemarks: z.string().optional().openapi({ example: 'Surface defect' }),
  nonConformingQty: numericField.openapi({ example: 5 }),
  nonConformingRemarks: z.string().optional().openapi({ example: 'Dimensional variation' }),
  status: z.string().default('Pending').openapi({ example: 'Completed' }),
}).openapi('CreateRouteCardLineInput')

const UpdateRouteCardLineInput = CreateRouteCardLineInput.partial().openapi('UpdateRouteCardLineInput')

/* ─────────── ROUTE CARD SAVE (header + lines) ─────────── */

const SaveRouteCardInput = z.object({
  header: CreateRouteCardInput.partial().openapi({ example: { routeCardNo: 'RC-001' } }),
  lines: z.array(CreateRouteCardLineInput.omit({ routeCardId: true })).optional().openapi({ example: [{ sequenceNo: 1, operationDetail: 'CNC Turning' }] }),
}).openapi('SaveRouteCardInput')

const UpdateSaveRouteCardInput = z.object({
  header: CreateRouteCardInput.partial().optional().openapi({ example: { status: 'In Progress' } }),
  lines: z.array(CreateRouteCardLineInput.omit({ routeCardId: true })).optional().openapi({ example: [{ sequenceNo: 1, operationDetail: 'CNC Turning' }] }),
}).openapi('UpdateSaveRouteCardInput')

/* ─────────── MACHINE SCHEDULE ─────────── */

const CreateMachineScheduleInput = z.object({
  scheduleId: z.string().min(1).openapi({ example: 'SCH-2024-001' }),
  machineName: z.string().min(1).openapi({ example: 'CNC Machine 01' }),
  workOrderBatchNumber: z.string().optional().openapi({ example: 'BATCH-001' }),
  operationDetail: z.string().optional().openapi({ example: 'CNC Turning' }),
  scheduledDate: z.string().optional().openapi({ example: '2024-03-15' }),
  shift: z.string().optional().openapi({ example: '1st Shift' }),
  setupTime: z.string().optional().openapi({ example: '00:30:00' }),
  machineTime: z.string().optional().openapi({ example: '08:00:00' }),
  status: z.string().default('Scheduled').openapi({ example: 'In Progress' }),
}).openapi('CreateMachineScheduleInput')

const UpdateMachineScheduleInput = CreateMachineScheduleInput.partial().openapi('UpdateMachineScheduleInput')

/* ─────────── LOG ENTRY ─────────── */

const CreateLogEntryInput = z.object({
  logNo: z.string().optional().openapi({ example: 'LOG-20260315-001' }),
  date: z.string().optional().openapi({ example: '2024-03-15' }),
  routeCardNo: z.string().min(1).openapi({ example: 'RC-2024-001' }),
  operationDetail: z.string().optional().openapi({ example: 'CNC Turning' }),
  machine: z.string().optional().openapi({ example: 'CNC-01' }),
  operatorName: z.string().min(1).openapi({ example: 'John Smith' }),
  startTime: z.string().optional().openapi({ example: '08:00' }),
  endTime: z.string().optional().openapi({ example: '16:00' }),
  quantityProduced: z.number().int().positive().openapi({ example: 50 }),
  quantityRejected: z.number().int().nonnegative().optional().openapi({ example: 2 }),
  rejectionReason: z.string().optional().openapi({ example: 'Surface defect' }),
  remarks: z.string().optional().openapi({ example: 'Completed ahead of schedule' }),
  acceptedQty: z.number().int().nonnegative().optional().openapi({ example: 48 }),
  qaBy: z.string().optional().openapi({ example: 'QA Inspector' }),
  qaAt: z.string().optional().openapi({ example: '2024-03-16T10:00:00.000Z' }),
}).openapi('CreateLogEntryInput')

const UpdateLogEntryInput = CreateLogEntryInput.partial().openapi('UpdateLogEntryInput')

/* ─────────── FIXTURE DETAIL ─────────── */

const CreateFixtureDetailInput = z.object({
  fixtureId: z.string().min(1).openapi({ example: 'FIX-001' }),
  fixtureName: z.string().min(1).openapi({ example: 'Jig Plate A' }),
  linkedPartNumber: z.string().optional().openapi({ example: 'PN-1001' }),
  linkedMachine: z.string().optional().openapi({ example: 'CNC-01' }),
  condition: z.string().default('Good').openapi({ example: 'Needs Repair' }),
  location: z.string().optional().openapi({ example: 'Tool Rack A3' }),
  lastMaintenanceDate: z.string().optional().openapi({ example: '2024-02-15' }),
  remarks: z.string().optional().openapi({ example: 'Inspect before next use' }),
}).openapi('CreateFixtureDetailInput')

const UpdateFixtureDetailInput = CreateFixtureDetailInput.partial().openapi('UpdateFixtureDetailInput')

/* ─────────── BATCH ─────────── */

const CreateBatchInput = z.object({
  workOrderId: z.string().optional().openapi({ example: '4c9f03b7-...' }),
  productId: z.string().min(1).openapi({ example: 'PRD-001' }),
  productNo: z.string().optional().openapi({ example: 'PRD-001' }),
  productName: z.string().optional().openapi({ example: 'Landing Gear Bracket' }),
  batchNumber: z.string().min(1).openapi({ example: 'BT-25-0001' }),
  seriesPrefix: z.string().optional().openapi({ example: 'BT-25' }),
  seriesStart: z.string().optional().openapi({ example: '0001' }),
  seriesEnd: z.string().optional().openapi({ example: '0050' }),
  challanNumber: z.string().optional().openapi({ example: 'CHN-2026-001' }),
  challanQuantity: z.string().optional().openapi({ example: '250' }),
  batchQuantity: z.string().optional().openapi({ example: '500' }),
  heatCode: z.string().optional().openapi({ example: 'HT-8842-A' }),
  committedDate: z.string().optional().openapi({ example: '2026-08-30' }),
  processId: z.string().optional().openapi({ example: '8eec828d-aca8-4e4b-9fd6-b1ac6a0b71c3' }),
  processName: z.string().optional().openapi({ example: 'Rough Milling' }),
}).openapi('CreateBatchInput')

const UpdateBatchInput = CreateBatchInput.partial().openapi('UpdateBatchInput')

/* ─────────── TOOL ─────────── */

const CreateToolInput = z.object({
  partNumber: z.string().min(1).openapi({ example: 'T01-EM-10MM' }),
  description: z.string().optional().openapi({ example: 'End Mill 10mm 4-flute' }),
  preferredHolder: z.string().optional().openapi({ example: 'BT40 ER32' }),
  operation: z.string().optional().openapi({ example: 'CNC Milling' }),
  overhang: z.string().optional().openapi({ example: '35mm' }),
  cuttingMinutes: z.string().optional().openapi({ example: '120' }),
  toolLife: z.string().optional().openapi({ example: '500 mins' }),
  images: z.array(z.string()).optional().openapi({ example: ['/uploads/abc.jpg'] }),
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
