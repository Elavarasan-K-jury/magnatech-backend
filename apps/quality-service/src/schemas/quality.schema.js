const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── QUALITY PLAN ─────────── */

const CreateQualityPlanLineInput = z.object({
  balloonNo: z.string().optional().openapi({ example: '1' }),
  zone: z.string().optional().openapi({ example: 'A' }),
  dimnDesc: z.string().optional().openapi({ example: 'Outer Diameter' }),
  characteristic: z.string().min(1).openapi({ example: 'Diameter' }),
  basicDimn: z.string().optional().openapi({ example: '25.40' }),
  tolLower: z.string().optional().openapi({ example: '-0.05' }),
  tolUpper: z.string().optional().openapi({ example: '+0.05' }),
  instrumentRequired: z.string().optional().openapi({ example: 'Vernier Caliper' }),
}).openapi('CreateQualityPlanLineInput')

const CreateQualityPlanInput = z.object({
  planId: z.string().optional().openapi({ example: 'QP-20260818-001' }),
  productPartNo: z.string().min(1).openapi({ example: 'PN-1001' }),
  productName: z.string().optional().openapi({ example: 'Bracket' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  processId: z.string().optional().openapi({ example: 'PD-001' }),
  processName: z.string().optional().openapi({ example: 'CNC Turning' }),
  lines: z.array(CreateQualityPlanLineInput).optional(),
}).openapi('CreateQualityPlanInput')

const UpdateQualityPlanInput = CreateQualityPlanInput.partial().openapi('UpdateQualityPlanInput')

/* ─────────── INCOMING INSPECTION ─────────── */

const CreateIncomingInspectionInput = z.object({
  inspectionNo: z.string().min(1).openapi({ example: 'II-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-01-15' }),
  supplierName: z.string().min(1).openapi({ example: 'ABC Suppliers' }),
  orderNumber: z.string().optional().nullable().openapi({ example: 'PO-001' }),
  partNumber: z.string().min(1).openapi({ example: 'PN-1001' }),
  qpRef: z.string().optional().nullable().openapi({ example: 'QP-001' }),
  quantityInspected: z.number().nonnegative().openapi({ example: 100 }),
  quantityAccepted: z.number().nonnegative().optional().openapi({ example: 95 }),
  quantityRejected: z.number().nonnegative().optional().openapi({ example: 5 }),
  rejectionReason: z.string().optional().nullable().openapi({ example: 'Out of tolerance' }),
  inspectedBy: z.string().optional().nullable().openapi({ example: 'John Doe' }),
  result: z.string().min(1).openapi({ example: 'Accepted' }),
}).openapi('CreateIncomingInspectionInput')

const UpdateIncomingInspectionInput = CreateIncomingInspectionInput.partial().openapi('UpdateIncomingInspectionInput')

const CreateInspectionReadingInput = z.object({
  qualityPlanId: z.string().min(1).openapi({ example: 'plan-uuid' }),
  qualityPlanLineId: z.string().min(1).openapi({ example: 'line-uuid' }),
  serialNumber: z.string().min(1).openapi({ example: 'S/N-001' }),
  actualValue: z.string().optional().openapi({ example: '25.42' }),
  remarks: z.string().optional().openapi({ example: 'Scratched surface' }),
}).openapi('CreateInspectionReadingInput')

/* ─────────── INPROCESS INSPECTION ─────────── */

const CreateInprocessInspectionInput = z.object({
  inspectionNo: z.string().min(1).openapi({ example: 'IP-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-02-10' }),
  routeCardNo: z.string().optional().openapi({ example: 'RC-001' }),
  operationDetail: z.string().optional().openapi({ example: 'Turning Operation' }),
  partNumber: z.string().optional().openapi({ example: 'PN-1001' }),
  qpRef: z.string().optional().openapi({ example: 'QP-001' }),
  batchId: z.string().optional().openapi({ example: 'batch-uuid' }),
  batchNumber: z.string().optional().openapi({ example: 'BT-25-0001' }),
  quantityChecked: z.number().positive().optional().openapi({ example: 50 }),
  quantityAccepted: z.number().positive().optional().openapi({ example: 48 }),
  quantityRejected: z.number().positive().optional().openapi({ example: 2 }),
  rejectionReason: z.string().optional().openapi({ example: 'Surface finish' }),
  inspectedBy: z.string().optional().openapi({ example: 'Jane Doe' }),
  result: z.string().optional().openapi({ example: 'Accepted' }),
  status: z.enum(['Draft', 'Completed']).optional().openapi({ example: 'Draft' }),
  lines: z.array(CreateInspectionReadingInput).optional(),
}).openapi('CreateInprocessInspectionInput')

const UpdateInprocessInspectionInput = CreateInprocessInspectionInput.partial().openapi('UpdateInprocessInspectionInput')

/* ─────────── FINAL INSPECTION ─────────── */

const CreateFinalInspectionInput = z.object({
  inspectionNo: z.string().min(1).openapi({ example: 'FI-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-03-01' }),
  workOrderBatchNumber: z.string().min(1).openapi({ example: 'WO-2024-001' }),
  partNumber: z.string().optional().openapi({ example: 'PN-1001' }),
  qpRef: z.string().optional().openapi({ example: 'QP-001' }),
  quantityInspected: z.number().positive().optional().openapi({ example: 50 }),
  quantityAccepted: z.number().positive().optional().openapi({ example: 50 }),
  quantityRejected: z.number().positive().optional().openapi({ example: 0 }),
  rejectionReason: z.string().optional().openapi({ example: 'N/A' }),
  inspectedBy: z.string().optional().openapi({ example: 'Quality Team' }),
  result: z.string().optional().openapi({ example: 'Pass' }),
  status: z.enum(['Draft', 'Completed']).optional().openapi({ example: 'Draft' }),
  lines: z.array(CreateInspectionReadingInput).optional(),
}).openapi('CreateFinalInspectionInput')

const UpdateFinalInspectionInput = CreateFinalInspectionInput.partial().openapi('UpdateFinalInspectionInput')

/* ─────────── FAI REPORT ─────────── */

const CreateFAILineInput = z.object({
  characteristicNo: z.string().min(1).openapi({ example: 'CH-01' }),
  characteristicDesc: z.string().min(1).openapi({ example: 'Outer Diameter' }),
  specification: z.string().optional().openapi({ example: '50.0 mm' }),
  tolerance: z.string().optional().openapi({ example: '+/-0.05' }),
  actualValue: z.string().optional().openapi({ example: '50.02' }),
  instrumentUsed: z.string().optional().openapi({ example: 'Micrometer' }),
  result: z.string().min(1).openapi({ example: 'Pass' }),
}).openapi('CreateFAILineInput')

const CreateFAIReportInput = z.object({
  faiNo: z.string().min(1).openapi({ example: 'FAI-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-04-01' }),
  partNumber: z.string().min(1).openapi({ example: 'PN-1001' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  workOrderBatchNumber: z.string().optional().openapi({ example: 'WO-2024-001' }),
  preparedBy: z.string().optional().openapi({ example: 'Engineer' }),
  overallStatus: z.string().min(1).openapi({ example: 'Pending' }),
  remarks: z.string().optional().openapi({ example: 'First article' }),
  lines: z.array(CreateFAILineInput).optional(),
}).openapi('CreateFAIReportInput')

const UpdateFAIReportInput = CreateFAIReportInput.partial().openapi('UpdateFAIReportInput')

/* ─────────── DIMENSION REPORT ─────────── */

const CreateDimensionLineInput = z.object({
  featureName: z.string().min(1).openapi({ example: 'Length' }),
  nominalValue: z.string().optional().openapi({ example: '100.0' }),
  tolerance: z.string().optional().openapi({ example: '+/-0.2' }),
  actualValue: z.string().optional().openapi({ example: '100.15' }),
  instrumentUsed: z.string().optional().openapi({ example: 'Vernier Caliper' }),
  result: z.string().min(1).openapi({ example: 'Pass' }),
}).openapi('CreateDimensionLineInput')

const CreateDimensionReportInput = z.object({
  reportNo: z.string().min(1).openapi({ example: 'DR-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-05-01' }),
  partNumber: z.string().min(1).openapi({ example: 'PN-1001' }),
  linkedInspectionType: z.string().min(1).openapi({ example: 'Final Inspection' }),
  linkedInspectionNo: z.string().optional().openapi({ example: 'FI-2024-001' }),
  measuredBy: z.string().optional().openapi({ example: 'Technician' }),
  overallResult: z.string().min(1).openapi({ example: 'Pass' }),
  remarks: z.string().optional().openapi({ example: 'All dimensions OK' }),
  lines: z.array(CreateDimensionLineInput).optional(),
}).openapi('CreateDimensionReportInput')

const UpdateDimensionReportInput = CreateDimensionReportInput.partial().openapi('UpdateDimensionReportInput')

/* ─────────── INSTRUMENT ─────────── */

const CreateInstrumentInput = z.object({
  instrumentId: z.string().min(1).openapi({ example: 'INS-001' }),
  instrumentName: z.string().min(1).openapi({ example: 'Digital Vernier Caliper' }),
  makeModel: z.string().optional().nullable().openapi({ example: 'Mitutoyo 500-196' }),
  range: z.string().optional().nullable().openapi({ example: '0-150mm' }),
  leastCount: z.string().optional().nullable().openapi({ example: '0.01mm' }),
  calibrationFrequency: z.string().optional().nullable().openapi({ example: '6 Months' }),
  acceptableError: z.string().optional().nullable().openapi({ example: '±0.02mm' }),
  dateOfPurchase: z.string().optional().nullable().openapi({ example: '2024-03-15' }),
  location: z.string().optional().nullable().openapi({ example: 'Quality Lab - Shelf A' }),
  remarks: z.string().optional().nullable().openapi({ example: 'New instrument' }),
}).openapi('CreateInstrumentInput')

const UpdateInstrumentInput = CreateInstrumentInput.partial().openapi('UpdateInstrumentInput')

/* ─────────── CALIBRATION PLAN ─────────── */

const CreateCalibrationPlanInput = z.object({
  calibrationId: z.string().min(1).openapi({ example: 'CAL-2024-001' }),
  instrumentId: z.string().min(1).openapi({ example: 'INS-001' }),
  instrumentName: z.string().min(1).openapi({ example: 'Vernier Caliper' }),
  agency: z.string().optional().nullable().openapi({ example: 'NABL Lab' }),
  frequency: z.string().min(1).openapi({ example: '6 Months' }),
  lastCalibrationDate: z.string().optional().nullable().openapi({ example: '2024-01-01' }),
  nextDueDate: z.string().optional().nullable().openapi({ example: '2024-07-01' }),
  certNo: z.string().optional().nullable().openapi({ example: 'CERT-001' }),
  status: z.string().min(1).openapi({ example: 'Active' }),
  remarks: z.string().optional().nullable().openapi({ example: 'On schedule' }),
}).openapi('CreateCalibrationPlanInput')

const UpdateCalibrationPlanInput = CreateCalibrationPlanInput.partial().openapi('UpdateCalibrationPlanInput')

const CreateCalibrationHistoryInput = z.object({
  calibrationDate: z.string().min(1).openapi({ example: '2026-08-19' }),
  certNo: z.string().optional().nullable().openapi({ example: 'CERT-101' }),
  remarks: z.string().optional().nullable().openapi({ example: 'Calibrated at NABL lab' }),
}).openapi('CreateCalibrationHistoryInput')

module.exports = {
  CreateQualityPlanInput, UpdateQualityPlanInput,
  CreateIncomingInspectionInput, UpdateIncomingInspectionInput,
  CreateInprocessInspectionInput, UpdateInprocessInspectionInput,
  CreateFinalInspectionInput, UpdateFinalInspectionInput,
  CreateInspectionReadingInput,
  CreateFAIReportInput, UpdateFAIReportInput,
  CreateDimensionReportInput, UpdateDimensionReportInput,
  CreateInstrumentInput, UpdateInstrumentInput,
  CreateCalibrationPlanInput, UpdateCalibrationPlanInput,
  CreateCalibrationHistoryInput,
}
