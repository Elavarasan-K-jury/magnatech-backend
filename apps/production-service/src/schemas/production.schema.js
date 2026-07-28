const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── ROUTE CARD ─────────── */

const CreateRouteCardInput = z.object({
  routeCardNo: z.string().min(1).openapi({ example: 'RC-2024-001' }),
  workOrderId: z.string().min(1).openapi({ example: 'WO-2024-001' }),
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
  sequenceNo: z.number().int().openapi({ example: 1 }),
  operationDetail: z.string().optional().openapi({ example: 'CNC Turning' }),
  machineAssigned: z.string().optional().openapi({ example: 'CNC-01' }),
  setupTime: z.string().optional().openapi({ example: '00:30:00' }),
  machineTime: z.string().optional().openapi({ example: '02:00:00' }),
  status: z.string().default('Pending').openapi({ example: 'Completed' }),
}).openapi('CreateRouteCardLineInput')

const UpdateRouteCardLineInput = CreateRouteCardLineInput.partial().openapi('UpdateRouteCardLineInput')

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
  logNo: z.string().min(1).openapi({ example: 'LOG-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-03-15' }),
  routeCardNo: z.string().min(1).openapi({ example: 'RC-2024-001' }),
  operationDetail: z.string().optional().openapi({ example: 'CNC Turning' }),
  machine: z.string().optional().openapi({ example: 'CNC-01' }),
  operatorName: z.string().min(1).openapi({ example: 'John Smith' }),
  startTime: z.string().optional().openapi({ example: '08:00' }),
  endTime: z.string().optional().openapi({ example: '16:00' }),
  quantityProduced: z.number().int().default(0).openapi({ example: 50 }),
  quantityRejected: z.number().int().optional().openapi({ example: 2 }),
  rejectionReason: z.string().optional().openapi({ example: 'Surface defect' }),
  remarks: z.string().optional().openapi({ example: 'Completed ahead of schedule' }),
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

module.exports = {
  CreateRouteCardInput, UpdateRouteCardInput,
  CreateRouteCardLineInput, UpdateRouteCardLineInput,
  CreateMachineScheduleInput, UpdateMachineScheduleInput,
  CreateLogEntryInput, UpdateLogEntryInput,
  CreateFixtureDetailInput, UpdateFixtureDetailInput,
}
