const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── MACHINE ─────────── */

const CreateMachineInput = z.object({
  machineId: z.string().min(1).openapi({ example: 'MCH-001' }),
  machineName: z.string().min(1).openapi({ example: 'CNC Lathe' }),
  machineType: z.string().min(1).openapi({ example: 'CNC' }),
  makeModel: z.string().nullish().openapi({ example: 'Fanuc Series Oi' }),
  location: z.string().nullish().openapi({ example: 'Building A, Floor 1' }),
  status: z.string().min(1).openapi({ example: 'Active' }),
  installationDate: z.string().nullish().openapi({ example: '2024-01-15' }),
  maintenanceTypes: z.array(z.string()).nullish().openapi({ example: ['Monthly', 'Quarterly'] }),
  specification: z.string().nullish().openapi({ example: 'Max RPM: 12000, Travel: 800x500x400mm' }),
  remarks: z.string().nullish().openapi({ example: 'New machine' }),
}).openapi('CreateMachineInput')

const UpdateMachineInput = CreateMachineInput.partial().openapi('UpdateMachineInput')

/* ─────────── PLANNED MAINTENANCE ─────────── */

const checkpointSchema = z.object({
  id: z.string().nullish().openapi({ example: 'cp-1' }),
  text: z.string().min(1).openapi({ example: 'Check coolant level' }),
}).openapi('Checkpoint')

const CreatePlannedMaintenanceInput = z.object({
  pmId: z.string().nullish().openapi({ example: 'PM-20260813-001' }),
  machineId: z.string().min(1).openapi({ example: 'MCH-001' }),
  machineName: z.string().min(1).openapi({ example: 'CNC Lathe' }),
  maintenanceType: z.string().nullish().openapi({ example: 'Preventive' }),
  frequency: z.string().min(1).openapi({ example: 'Monthly' }),
  frequencyValue: z.number().int().nullish().openapi({ example: 30 }),
  checkpoints: z.array(checkpointSchema).max(10).nullish().openapi({ example: [{ text: 'Check coolant level' }] }),
  lastDoneDate: z.string().nullish().openapi({ example: '2024-06-15' }),
  nextDueDate: z.string().nullish().openapi({ example: '2024-07-15' }),
  responsiblePerson: z.string().nullish().openapi({ example: 'John Doe (Production - Technician)' }),
  status: z.string().nullish().openapi({ example: 'Active' }),
}).openapi('CreatePlannedMaintenanceInput')

const UpdatePlannedMaintenanceInput = CreatePlannedMaintenanceInput.partial().openapi('UpdatePlannedMaintenanceInput')

/* ─────────── MAINTENANCE DETAIL ─────────── */

const checklistItemSchema = z.object({
  id: z.string().nullish().openapi({ example: 'cp-1' }),
  text: z.string().min(1).openapi({ example: 'Check coolant level' }),
  isChecked: z.boolean().nullish().openapi({ example: true }),
}).openapi('ChecklistItem')

const CreateMaintenanceDetailInput = z.object({
  maintenanceNo: z.string().nullish().openapi({ example: 'MT-20260813-001' }),
  date: z.string().nullish().openapi({ example: '2024-06-20' }),
  machineId: z.string().min(1).openapi({ example: 'MCH-001' }),
  machineName: z.string().min(1).openapi({ example: 'CNC Lathe' }),
  relatedPmId: z.string().nullish().openapi({ example: 'PM-001' }),
  plannedMaintenanceId: z.string().uuid().nullish().openapi({ example: '4c9f03b7-...' }),
  maintenanceType: z.enum(['Planned', 'Breakdown']).openapi({ example: 'Planned' }),
  checklist: z.array(checklistItemSchema).nullish().openapi({ example: [{ text: 'Check coolant level', isChecked: true }] }),
  problemDescription: z.string().nullish().openapi({ example: 'Spindle overheating' }),
  actionTaken: z.string().nullish().openapi({ example: 'Replaced bearing' }),
  sparesUsed: z.string().nullish().openapi({ example: 'Bearing SKF-6205' }),
  downtimeStart: z.string().nullish().openapi({ example: '2024-06-20T09:00:00Z' }),
  downtimeEnd: z.string().nullish().openapi({ example: '2024-06-20T11:30:00Z' }),
  downtimeDuration: z.string().nullish().openapi({ example: '2.5 hours' }),
  technicianName: z.string().min(1).openapi({ example: 'Jane Smith' }),
  status: z.string().nullish().openapi({ example: 'Completed' }),
}).openapi('CreateMaintenanceDetailInput')

const UpdateMaintenanceDetailInput = CreateMaintenanceDetailInput.partial().openapi('UpdateMaintenanceDetailInput')

/* ─────────── SPARES ─────────── */

const CreateSpareInput = z.object({
  sparePartId: z.string().min(1).openapi({ example: 'SP-001' }),
  sparePartName: z.string().min(1).openapi({ example: 'Bearing SKF-6205' }),
  linkedMachineId: z.string().nullish().openapi({ example: 'MCH-001' }),
  linkedMachineName: z.string().nullish().openapi({ example: 'CNC Lathe' }),
  quantityInStock: z.number().positive().nullish().openapi({ example: 50 }),
  unit: z.string().min(1).openapi({ example: 'Pcs' }),
  reorderLevel: z.number().int().nullish().openapi({ example: 10 }),
  supplierName: z.string().nullish().openapi({ example: 'Bearing House Ltd' }),
  lastPurchaseDate: z.string().nullish().openapi({ example: '2024-05-10' }),
  storageLocation: z.string().nullish().openapi({ example: 'Rack A, Shelf 3' }),
  remarks: z.string().nullish().openapi({ example: 'Consumable' }),
}).openapi('CreateSpareInput')

const UpdateSpareInput = CreateSpareInput.partial().openapi('UpdateSpareInput')

module.exports = {
  CreateMachineInput, UpdateMachineInput,
  CreatePlannedMaintenanceInput, UpdatePlannedMaintenanceInput,
  CreateMaintenanceDetailInput, UpdateMaintenanceDetailInput,
  CreateSpareInput, UpdateSpareInput,
}
