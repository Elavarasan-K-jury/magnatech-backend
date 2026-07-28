const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── QUALITY PLAN ─────────── */

const CreateQualityPlanInput = z.object({
  planId: z.string().min(1).openapi({ example: 'QP-001' }),
  productPartNo: z.string().min(1).openapi({ example: 'PN-1001' }),
  revision: z.string().optional().openapi({ example: 'A' }),
  characteristic: z.string().min(1).openapi({ example: 'Diameter' }),
  specification: z.string().optional().openapi({ example: '25.4 +/- 0.1' }),
  tolerance: z.string().optional().openapi({ example: '+/-0.1' }),
  inspectionStage: z.string().min(1).openapi({ example: 'Incoming' }),
  instrumentRequired: z.string().optional().openapi({ example: 'Vernier Caliper' }),
  samplingPlan: z.string().optional().openapi({ example: 'AQL 1.0' }),
  remarks: z.string().optional().openapi({ example: 'Critical dimension' }),
}).openapi('CreateQualityPlanInput')

const UpdateQualityPlanInput = CreateQualityPlanInput.partial().openapi('UpdateQualityPlanInput')

/* ─────────── INCOMING INSPECTION ─────────── */

const CreateIncomingInspectionInput = z.object({
  inspectionNo: z.string().min(1).openapi({ example: 'II-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-01-15' }),
  supplierName: z.string().min(1).openapi({ example: 'ABC Suppliers' }),
  orderNumber: z.string().optional().openapi({ example: 'PO-001' }),
  partNumber: z.string().min(1).openapi({ example: 'PN-1001' }),
  qpRef: z.string().optional().openapi({ example: 'QP-001' }),
  quantityInspected: z.number().positive().openapi({ example: 100 }),
  quantityAccepted: z.number().positive().optional().openapi({ example: 95 }),
  quantityRejected: z.number().positive().optional().openapi({ example: 5 }),
  rejectionReason: z.string().optional().openapi({ example: 'Out of tolerance' }),
  inspectedBy: z.string().optional().openapi({ example: 'John Doe' }),
  result: z.string().min(1).openapi({ example: 'Accepted' }),
}).openapi('CreateIncomingInspectionInput')

const UpdateIncomingInspectionInput = CreateIncomingInspectionInput.partial().openapi('UpdateIncomingInspectionInput')

/* ─────────── INPROCESS INSPECTION ─────────── */

const CreateInprocessInspectionInput = z.object({
  inspectionNo: z.string().min(1).openapi({ example: 'IP-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-02-10' }),
  routeCardNo: z.string().min(1).openapi({ example: 'RC-001' }),
  operationDetail: z.string().optional().openapi({ example: 'Turning Operation' }),
  partNumber: z.string().optional().openapi({ example: 'PN-1001' }),
  qpRef: z.string().optional().openapi({ example: 'QP-001' }),
  quantityChecked: z.number().positive().openapi({ example: 50 }),
  quantityAccepted: z.number().positive().optional().openapi({ example: 48 }),
  quantityRejected: z.number().positive().optional().openapi({ example: 2 }),
  rejectionReason: z.string().optional().openapi({ example: 'Surface finish' }),
  inspectedBy: z.string().optional().openapi({ example: 'Jane Doe' }),
  result: z.string().min(1).openapi({ example: 'Accepted' }),
}).openapi('CreateInprocessInspectionInput')

const UpdateInprocessInspectionInput = CreateInprocessInspectionInput.partial().openapi('UpdateInprocessInspectionInput')

/* ─────────── FINAL INSPECTION ─────────── */

const CreateFinalInspectionInput = z.object({
  inspectionNo: z.string().min(1).openapi({ example: 'FI-2024-001' }),
  date: z.string().optional().openapi({ example: '2024-03-01' }),
  workOrderBatchNumber: z.string().min(1).openapi({ example: 'WO-2024-001' }),
  partNumber: z.string().optional().openapi({ example: 'PN-1001' }),
  qpRef: z.string().optional().openapi({ example: 'QP-001' }),
  quantityInspected: z.number().positive().openapi({ example: 50 }),
  quantityAccepted: z.number().positive().optional().openapi({ example: 50 }),
  quantityRejected: z.number().positive().optional().openapi({ example: 0 }),
  rejectionReason: z.string().optional().openapi({ example: 'N/A' }),
  inspectedBy: z.string().optional().openapi({ example: 'Quality Team' }),
  result: z.string().min(1).openapi({ example: 'Pass' }),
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
  instrumentName: z.string().min(1).openapi({ example: 'Vernier Caliper' }),
  type: z.string().min(1).openapi({ example: 'Measuring' }),
  range: z.string().optional().openapi({ example: '0-150mm' }),
  leastCount: z.string().optional().openapi({ example: '0.01mm' }),
  makeModel: z.string().optional().openapi({ example: 'Mitutoyo 500-196' }),
  location: z.string().optional().openapi({ example: 'Lab A' }),
  calibrationStatus: z.string().min(1).openapi({ example: 'Calibrated' }),
  remarks: z.string().optional().openapi({ example: 'New instrument' }),
}).openapi('CreateInstrumentInput')

const UpdateInstrumentInput = CreateInstrumentInput.partial().openapi('UpdateInstrumentInput')

/* ─────────── CALIBRATION PLAN ─────────── */

const CreateCalibrationPlanInput = z.object({
  calibrationId: z.string().min(1).openapi({ example: 'CAL-2024-001' }),
  instrumentId: z.string().min(1).openapi({ example: 'INS-001' }),
  instrumentName: z.string().min(1).openapi({ example: 'Vernier Caliper' }),
  agency: z.string().optional().openapi({ example: 'NABL Lab' }),
  frequency: z.string().min(1).openapi({ example: '6 Months' }),
  lastCalibrationDate: z.string().optional().openapi({ example: '2024-01-01' }),
  nextDueDate: z.string().optional().openapi({ example: '2024-07-01' }),
  certNo: z.string().optional().openapi({ example: 'CERT-001' }),
  status: z.string().min(1).openapi({ example: 'Active' }),
  remarks: z.string().optional().openapi({ example: 'On schedule' }),
}).openapi('CreateCalibrationPlanInput')

const UpdateCalibrationPlanInput = CreateCalibrationPlanInput.partial().openapi('UpdateCalibrationPlanInput')

module.exports = {
  CreateQualityPlanInput, UpdateQualityPlanInput,
  CreateIncomingInspectionInput, UpdateIncomingInspectionInput,
  CreateInprocessInspectionInput, UpdateInprocessInspectionInput,
  CreateFinalInspectionInput, UpdateFinalInspectionInput,
  CreateFAIReportInput, UpdateFAIReportInput,
  CreateDimensionReportInput, UpdateDimensionReportInput,
  CreateInstrumentInput, UpdateInstrumentInput,
  CreateCalibrationPlanInput, UpdateCalibrationPlanInput,
}
