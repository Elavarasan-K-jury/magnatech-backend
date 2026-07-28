const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── MACHINE ─────────── */

const CreateMachineInput = z.object({
  machineId: z.string().min(1).openapi({ example: 'MCH-001' }),
  machineName: z.string().min(1).openapi({ example: 'CNC Lathe' }),
  machineType: z.string().min(1).openapi({ example: 'CNC' }),
  makeModel: z.string().optional().openapi({ example: 'Fanuc Series Oi' }),
  location: z.string().optional().openapi({ example: 'Building A, Floor 1' }),
  status: z.string().min(1).openapi({ example: 'Active' }),
  installationDate: z.string().optional().openapi({ example: '2024-01-15' }),
  remarks: z.string().optional().openapi({ example: 'New machine' }),
}).openapi('CreateMachineInput')

const UpdateMachineInput = CreateMachineInput.partial().openapi('UpdateMachineInput')

/* ─────────── PLANNED MAINTENANCE ─────────── */

const CreatePlannedMaintenanceInput = z.object({
  pmId: z.string().min(1).openapi({ example: 'PM-001' }),
  machineId: z.string().min(1).openapi({ example: 'MCH-001' }),
  machineName: z.string().min(1).openapi({ example: 'CNC Lathe' }),
  maintenanceType: z.string().min(1).openapi({ example: 'Preventive' }),
  frequency: z.string().min(1).openapi({ example: 'Monthly' }),
  frequencyValue: z.number().int().optional().openapi({ example: 30 }),
  lastDoneDate: z.string().optional().openapi({ example: '2024-06-15' }),
  nextDueDate: z.string().optional().openapi({ example: '2024-07-15' }),
  responsiblePerson: z.string().optional().openapi({ example: 'John Doe' }),
  status: z.string().min(1).openapi({ example: 'Pending' }),
}).openapi('CreatePlannedMaintenanceInput')

const UpdatePlannedMaintenanceInput = CreatePlannedMaintenanceInput.partial().openapi('UpdatePlannedMaintenanceInput')

/* ─────────── MAINTENANCE DETAIL ─────────── */

const CreateMaintenanceDetailInput = z.object({
  maintenanceNo: z.string().min(1).openapi({ example: 'MTN-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-06-20' }),
  machineId: z.string().min(1).openapi({ example: 'MCH-001' }),
  machineName: z.string().min(1).openapi({ example: 'CNC Lathe' }),
  relatedPmId: z.string().optional().openapi({ example: 'PM-001' }),
  maintenanceType: z.string().min(1).openapi({ example: 'Corrective' }),
  problemDescription: z.string().min(1).openapi({ example: 'Spindle overheating' }),
  actionTaken: z.string().optional().openapi({ example: 'Replaced bearing' }),
  sparesUsed: z.string().optional().openapi({ example: 'Bearing SKF-6205' }),
  downtimeStart: z.string().optional().openapi({ example: '2024-06-20T09:00:00Z' }),
  downtimeEnd: z.string().optional().openapi({ example: '2024-06-20T11:30:00Z' }),
  downtimeDuration: z.string().optional().openapi({ example: '2.5 hours' }),
  technicianName: z.string().min(1).openapi({ example: 'Jane Smith' }),
  status: z.string().min(1).openapi({ example: 'Completed' }),
}).openapi('CreateMaintenanceDetailInput')

const UpdateMaintenanceDetailInput = CreateMaintenanceDetailInput.partial().openapi('UpdateMaintenanceDetailInput')

/* ─────────── SPARES ─────────── */

const CreateSpareInput = z.object({
  sparePartId: z.string().min(1).openapi({ example: 'SP-001' }),
  sparePartName: z.string().min(1).openapi({ example: 'Bearing SKF-6205' }),
  linkedMachineId: z.string().optional().openapi({ example: 'MCH-001' }),
  linkedMachineName: z.string().optional().openapi({ example: 'CNC Lathe' }),
  quantityInStock: z.number().positive().optional().openapi({ example: 50 }),
  unit: z.string().min(1).openapi({ example: 'Pcs' }),
  reorderLevel: z.number().int().optional().openapi({ example: 10 }),
  supplierName: z.string().optional().openapi({ example: 'Bearing House Ltd' }),
  lastPurchaseDate: z.string().optional().openapi({ example: '2024-05-10' }),
  storageLocation: z.string().optional().openapi({ example: 'Rack A, Shelf 3' }),
  remarks: z.string().optional().openapi({ example: 'Consumable' }),
}).openapi('CreateSpareInput')

const UpdateSpareInput = CreateSpareInput.partial().openapi('UpdateSpareInput')

module.exports = {
  CreateMachineInput, UpdateMachineInput,
  CreatePlannedMaintenanceInput, UpdatePlannedMaintenanceInput,
  CreateMaintenanceDetailInput, UpdateMaintenanceDetailInput,
  CreateSpareInput, UpdateSpareInput,
}
