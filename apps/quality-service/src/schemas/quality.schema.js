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
  samplesRequired: z.number().int().nonnegative().optional().openapi({ example: 5 }),
  lines: z.array(CreateQualityPlanLineInput).optional(),
}).openapi('CreateQualityPlanInput')

const UpdateQualityPlanInput = CreateQualityPlanInput.partial().openapi('UpdateQualityPlanInput')

/* ─────────── INCOMING INSPECTION ─────────── */

const CreateInspectionReadingInput = z.object({
  qualityPlanId: z.string().min(1).openapi({ example: 'plan-uuid' }),
  qualityPlanLineId: z.string().min(1).openapi({ example: 'line-uuid' }),
  serialNumber: z.string().min(1).openapi({ example: 'S/N-001' }),
  actualValue: z.string().optional().openapi({ example: '25.42' }),
  remarks: z.string().optional().openapi({ example: 'Scratched surface' }),
}).openapi('CreateInspectionReadingInput')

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
  lines: z.array(CreateInspectionReadingInput).optional(),
}).openapi('CreateIncomingInspectionInput')

const UpdateIncomingInspectionInput = CreateIncomingInspectionInput.partial().openapi('UpdateIncomingInspectionInput')

/* ─────────── INPROCESS INSPECTION ─────────── */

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
  workOrderId: z.string().uuid().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  quantityChecked: z.number().positive().optional().openapi({ example: 50 }),
  quantityAccepted: z.number().positive().optional().openapi({ example: 48 }),
  quantityRejected: z.number().positive().optional().openapi({ example: 2 }),
  rejectionReason: z.string().optional().openapi({ example: 'Surface finish' }),
  inspectedBy: z.string().optional().openapi({ example: 'Jane Doe' }),
  customerName: z.string().optional().openapi({ example: 'Acme Corp' }),
  orderNumber: z.string().optional().openapi({ example: 'WO-2024-001' }),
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
  workOrderId: z.string().uuid().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  partNumber: z.string().optional().openapi({ example: 'PN-1001' }),
  qpRef: z.string().optional().openapi({ example: 'QP-001' }),
  quantityInspected: z.number().positive().optional().openapi({ example: 50 }),
  quantityAccepted: z.number().positive().optional().openapi({ example: 50 }),
  quantityRejected: z.number().positive().optional().openapi({ example: 0 }),
  rejectionReason: z.string().optional().openapi({ example: 'N/A' }),
  inspectedBy: z.string().optional().openapi({ example: 'Quality Team' }),
  customerName: z.string().optional().openapi({ example: 'Acme Corp' }),
  orderNumber: z.string().optional().openapi({ example: 'WO-2024-001' }),
  result: z.string().optional().openapi({ example: 'Pass' }),
  status: z.enum(['Draft', 'Completed']).optional().openapi({ example: 'Draft' }),
  lines: z.array(CreateInspectionReadingInput).optional(),
}).openapi('CreateFinalInspectionInput')

const UpdateFinalInspectionInput = CreateFinalInspectionInput.partial().openapi('UpdateFinalInspectionInput')

/* ─────────── FAI REPORT (AS9102 Rev C) ─────────── */

const FAIIndexPartSchema = z.object({
  id: z.string().uuid().optional(),
  indexNo: z.number().int().optional(),
  partNumber: z.string().optional().nullable(),
  partName: z.string().optional().nullable(),
  serialNumber: z.string().optional().nullable(),
  fairIdentifier: z.string().optional().nullable(),
  comments: z.string().optional().nullable(),
})

const FAIMaterialProcessSchema = z.object({
  id: z.string().uuid().optional(),
  lineNo: z.number().int().optional(),
  materialProcessName: z.string().optional().nullable(),
  specRevNumber: z.string().optional().nullable(),
  supplierName: z.string().optional().nullable(),
  supplierCode: z.string().optional().nullable(),
  certOfConformanceNo: z.string().optional().nullable(),
  functionalTestReq: z.boolean().optional().nullable(),
})

const FAILineSchema = z.object({
  id: z.string().uuid().optional(),
  charNo: z.number().int().optional(),
  referenceLocation: z.string().optional().nullable(),
  characteristicDesignator: z.string().optional().nullable(),
  engineeringRequirement: z.string().optional().nullable(),
  upperTol: z.string().optional().nullable(),
  lowerTol: z.string().optional().nullable(),
  actualData: z.string().optional().nullable(),
  result: z.string().optional().nullable(),
  inspectionMethod: z.string().optional().nullable(),
})

const CreateFAIReportInput = z.object({
  productNumber: z.string().optional().nullable(),
  productName: z.string().optional().nullable(),
  serialNumber: z.string().optional().nullable(),
  fairIdentifier: z.string().optional().nullable(),
  productRevision: z.string().optional().nullable(),
  drawingNumber: z.string().optional().nullable(),
  drawingRev: z.string().optional().nullable(),
  crossRefEco: z.string().optional().nullable(),
  manufacturingOrg: z.string().optional().nullable(),
  poNumber: z.string().optional().nullable(),
  detailAssyFai: z.enum(['detail', 'assy']).optional().nullable(),
  materialType: z.string().optional().nullable(),
  customerName: z.string().optional().nullable(),
  reasonForFai: z.string().optional().nullable(),
  programProject: z.string().optional().nullable(),
  preparedByName: z.string().optional().nullable(),
  preparedByDate: z.string().optional().nullable(),
  reviewedByName: z.string().optional().nullable(),
  reviewedByDate: z.string().optional().nullable(),
  customerApprovedName: z.string().optional().nullable(),
  customerApprovedDate: z.string().optional().nullable(),
  status: z.enum(['draft', 'step1_complete', 'step2_complete', 'step3_complete', 'submitted', 'approved']).optional(),
  indexParts: z.array(FAIIndexPartSchema).optional(),
  materialProcesses: z.array(FAIMaterialProcessSchema).optional(),
  characteristics: z.array(FAILineSchema).optional(),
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
  certificateUrl: z.string().optional().nullable().openapi({ example: '/uploads/abc.pdf' }),
  certificateFileName: z.string().optional().nullable().openapi({ example: 'certificate.pdf' }),
}).openapi('CreateCalibrationHistoryInput')

/* ─────────── PREVENTIVE ACTION ─────────── */

const CreatePreventiveActionInput = z.object({
  teamMember: z.string().optional().nullable().openapi({ example: 'John Doe' }),
  whatToChange: z.string().optional().nullable().openapi({ example: 'Update inspection checklist' }),
  targetDate: z.string().optional().nullable().openapi({ example: '2026-09-15' }),
  remarks: z.string().optional().nullable().openapi({ example: 'Checklist updated and deployed' }),
  status: z.enum(['pending', 'done']).optional().openapi({ example: 'pending' }),
  doneDate: z.string().optional().nullable().openapi({ example: '2026-09-10' }),
}).openapi('CreatePreventiveActionInput')

const UpdatePreventiveActionInput = CreatePreventiveActionInput.partial().openapi('UpdatePreventiveActionInput')

/* ─────────── NON-CONFORMANCE REPORT ─────────── */

const CreateNonConformanceReportInput = z.object({
  ncNumber: z.string().optional().openapi({ example: 'NCR-2026-001' }),
  source: z.enum(['incoming_inspection', 'inprocess_inspection', 'final_inspection', 'customer_complaint']).openapi({ example: 'incoming_inspection' }),
  sourceReferenceId: z.string().uuid().optional().nullable().openapi({ example: 'uuid' }),
  sourceReferenceNo: z.string().optional().nullable().openapi({ example: 'II-001' }),
  partNumber: z.string().optional().nullable().openapi({ example: 'PN-1001' }),
  partName: z.string().optional().nullable().openapi({ example: 'Bracket' }),
  batchNumber: z.string().optional().nullable().openapi({ example: 'BT-001' }),
  workOrderId: z.string().uuid().optional().nullable().openapi({ example: 'uuid' }),
  description: z.string().min(1).openapi({ example: 'Outer diameter out of tolerance on 2 of 3 samples' }),
  severity: z.enum(['minor', 'major', 'critical']).openapi({ example: 'major' }),
  disposition: z.enum(['pending', 'use_as_is', 'rework', 'scrap', 'return_to_vendor']).optional().openapi({ example: 'pending' }),
  dispositionApprovedBy: z.string().optional().nullable().openapi({ example: 'Jane Smith' }),
  dispositionDate: z.string().optional().nullable().openapi({ example: '2026-08-22' }),
  dispositionRemarks: z.string().optional().nullable().openapi({ example: 'Rework by machining' }),
  rootCause: z.string().optional().nullable().openapi({ example: 'Tool wear caused diameter increase' }),
  rootCausePdf: z.string().optional().nullable().openapi({ example: 'https://...' }),
  rootCausePdfName: z.string().optional().nullable().openapi({ example: 'root-cause-report.pdf' }),
  status: z.enum(['open', 'disposition_pending', 'capa_pending', 'closed']).optional().openapi({ example: 'open' }),
  raisedBy: z.string().optional().nullable().openapi({ example: 'John Doe' }),
  raisedDate: z.string().optional().nullable().openapi({ example: '2026-08-21' }),
  preventiveActions: z.array(CreatePreventiveActionInput.partial()).optional(),
}).openapi('CreateNonConformanceReportInput')

const UpdateNonConformanceReportInput = CreateNonConformanceReportInput.partial().openapi('UpdateNonConformanceReportInput')

/* ─────────── CAPA RECORD ─────────── */

const CreateCAPARecordInput = z.object({
  correctiveAction: z.string().optional().nullable().openapi({ example: 'Replace worn tool' }),
  preventiveAction: z.string().optional().nullable().openapi({ example: 'Add tool wear monitoring' }),
  owner: z.string().optional().nullable().openapi({ example: 'John Doe' }),
  dueDate: z.string().optional().nullable().openapi({ example: '2026-09-21' }),
  status: z.enum(['open', 'in_progress', 'verified', 'closed']).optional().openapi({ example: 'open' }),
  effectivenessVerifiedBy: z.string().optional().nullable().openapi({ example: 'QA Lead' }),
  effectivenessVerifiedDate: z.string().optional().nullable().openapi({ example: '2026-10-01' }),
  effectivenessRemarks: z.string().optional().nullable().openapi({ example: 'Verified on next 5 batches' }),
}).openapi('CreateCAPARecordInput')

const UpdateCAPARecordInput = CreateCAPARecordInput.partial().openapi('UpdateCAPARecordInput')

/* ─────────── CUSTOMER COMPLAINT ─────────── */

const CreateCustomerComplaintInput = z.object({
  complaintNumber: z.string().optional().openapi({ example: 'CC-2026-001' }),
  customerId: z.string().uuid().openapi({ example: 'uuid' }),
  customerName: z.string().optional().nullable().openapi({ example: 'ABC Corp' }),
  saleInvoiceId: z.string().uuid().optional().nullable().openapi({ example: 'uuid' }),
  workOrderId: z.string().uuid().optional().nullable().openapi({ example: 'uuid' }),
  batchNumber: z.string().optional().nullable().openapi({ example: 'BATCH-001' }),
  partNumber: z.string().min(1).openapi({ example: 'PN-1001' }),
  partName: z.string().optional().nullable().openapi({ example: 'Bracket' }),
  complaintDate: z.string().min(1).openapi({ example: '2026-08-21' }),
  complaintMode: z.enum(['email', 'call', 'portal', 'other']).openapi({ example: 'email' }),
  description: z.string().min(1).openapi({ example: 'Customer reported surface defects on received parts' }),
  severity: z.enum(['minor', 'major', 'critical']).openapi({ example: 'major' }),
  rmaRequired: z.boolean().optional().openapi({ example: true }),
  rmaNumber: z.string().optional().nullable().openapi({ example: 'RMA-2026-001' }),
  status: z.enum(['open', 'under_investigation', 'ncr_raised', 'resolved', 'closed']).optional().openapi({ example: 'open' }),
  approvedRemarks: z.string().optional().nullable().openapi({ example: 'Approved after review' }),
  approvedBy: z.string().optional().nullable().openapi({ example: 'Sanjay M' }),
  approvedDate: z.string().optional().nullable().openapi({ example: '2026-09-02' }),
  ncrId: z.string().uuid().optional().nullable().openapi({ example: 'uuid' }),
  preventiveActions: z.array(CreatePreventiveActionInput.partial()).optional(),
}).openapi('CreateCustomerComplaintInput')

const UpdateCustomerComplaintInput = CreateCustomerComplaintInput.partial().openapi('UpdateCustomerComplaintInput')

/* ─────────── 8D REPORT ─────────── */

const EightDTeamMemberSchema = z.object({
  id: z.string().uuid().optional(),
  employeeId: z.string().uuid().optional().nullable(),
  employeeName: z.string().optional().nullable(),
  role: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
})

const EightDIcaActionSchema = z.object({
  id: z.string().uuid().optional(),
  actionText: z.string().optional().nullable(),
})

const EightDWhyRowSchema = z.object({
  id: z.string().uuid().optional(),
  whyText: z.string().optional().nullable(),
  rootCause: z.string().optional().nullable(),
})

const EightDCorrectiveActionSchema = z.object({
  id: z.string().uuid().optional(),
  responsible: z.string().optional().nullable(),
  action: z.string().optional().nullable(),
  targetDate: z.string().optional().nullable(),
  remarks: z.string().optional().nullable(),
})

const EightDSimilarProcessSchema = z.object({
  id: z.string().uuid().optional(),
  productId: z.string().uuid().optional().nullable(),
  productNumber: z.string().optional().nullable(),
  productName: z.string().optional().nullable(),
  processName: z.string().optional().nullable(),
})

const CreateEightDReportInput = z.object({
  productId: z.string().uuid().optional().nullable(),
  productNumber: z.string().optional().nullable(),
  productName: z.string().optional().nullable(),
  customerName: z.string().optional().nullable(),
  customerPoNumber: z.string().optional().nullable(),
  dateOfComplaint: z.string().optional().nullable(),
  targetClosureDate: z.string().optional().nullable(),
  quantityAffected: z.number().int().optional().nullable(),
  defectDescription: z.string().optional().nullable(),
  problemWhere: z.string().optional().nullable(),
  problemWhen: z.string().optional().nullable(),
  defectCategory: z.enum(['dimensional', 'visual', 'functional']).optional().nullable(),
  icaVerifiedBy: z.string().optional().nullable(),
  icaVerifiedDate: z.string().optional().nullable(),
  icaEffective: z.boolean().optional().nullable(),
  occurrenceRootCause: z.string().optional().nullable(),
  escapeRootCause: z.string().optional().nullable(),
  actionImplemented: z.boolean().optional().nullable(),
  actionImplementedDate: z.string().optional().nullable(),
  effectivenessVerified: z.boolean().optional().nullable(),
  effectivenessVerifiedDate: z.string().optional().nullable(),
  controlPlanUpdated: z.boolean().optional().nullable(),
  controlPlanRevNo: z.string().optional().nullable(),
  pfmeaUpdated: z.boolean().optional().nullable(),
  pfmeaRevNo: z.string().optional().nullable(),
  verifiedBySqe: z.string().optional().nullable(),
  sqeVerifiedDate: z.string().optional().nullable(),
  documentsUpdated: z.array(z.string()).optional().nullable(),
  allSectionsCompleted: z.boolean().optional().nullable(),
  approvedBy: z.string().optional().nullable(),
  dateOfClosure: z.string().optional().nullable(),
  status: z.enum(['draft', 'in_progress', 'pending_verification', 'closed']).optional(),
  teamMembers: z.array(EightDTeamMemberSchema).optional(),
  icaActions: z.array(EightDIcaActionSchema).optional(),
  whyRows: z.array(EightDWhyRowSchema).optional(),
  correctiveActions: z.array(EightDCorrectiveActionSchema).optional(),
  similarProcesses: z.array(EightDSimilarProcessSchema).optional(),
}).openapi('CreateEightDReportInput')

const UpdateEightDReportInput = CreateEightDReportInput.partial().openapi('UpdateEightDReportInput')

const UpdateEightDSectionInput = z.object({
  header: CreateEightDReportInput.partial().optional(),
  teamMembers: z.array(EightDTeamMemberSchema).optional(),
  icaActions: z.array(EightDIcaActionSchema).optional(),
  whyRows: z.array(EightDWhyRowSchema).optional(),
  correctiveActions: z.array(EightDCorrectiveActionSchema).optional(),
  similarProcesses: z.array(EightDSimilarProcessSchema).optional(),
}).openapi('UpdateEightDSectionInput')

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
  CreateNonConformanceReportInput, UpdateNonConformanceReportInput,
  CreateCAPARecordInput, UpdateCAPARecordInput,
  CreatePreventiveActionInput, UpdatePreventiveActionInput,
  CreateCustomerComplaintInput, UpdateCustomerComplaintInput,
  CreateEightDReportInput, UpdateEightDReportInput, UpdateEightDSectionInput,
}

