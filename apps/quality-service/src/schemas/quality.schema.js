const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── QUALITY PLAN ─────────── */

const CreateQualityPlanLineInput = z.object({
  balloonNo: z.string().nullish().openapi({ example: '1' }),
  zone: z.string().nullish().openapi({ example: 'A' }),
  dimnDesc: z.string().nullish().openapi({ example: 'Outer Diameter' }),
  characteristic: z.string().min(1).openapi({ example: 'Diameter' }),
  basicDimn: z.string().nullish().openapi({ example: '25.40' }),
  unit: z.string().nullish().openapi({ example: 'mm' }),
  tolLower: z.string().nullish().openapi({ example: '-0.05' }),
  tolUpper: z.string().nullish().openapi({ example: '+0.05' }),
  instrumentRequired: z.string().nullish().openapi({ example: 'Vernier Caliper' }),
}).openapi('CreateQualityPlanLineInput')

const CreateQualityPlanInput = z.object({
  planId: z.string().nullish().openapi({ example: 'QP-20260818-001' }),
  productPartNo: z.string().min(1).openapi({ example: 'PN-1001' }),
  productName: z.string().nullish().openapi({ example: 'Bracket' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  processId: z.string().nullish().openapi({ example: 'PD-001' }),
  processName: z.string().nullish().openapi({ example: 'CNC Turning' }),
  samplesRequired: z.number().int().nonnegative().nullish().openapi({ example: 5 }),
  finalInspection: z.boolean().nullish().openapi({ example: false }),
  lines: z.array(CreateQualityPlanLineInput).nullish(),
}).openapi('CreateQualityPlanInput')

const UpdateQualityPlanInput = CreateQualityPlanInput.partial().openapi('UpdateQualityPlanInput')

/* ─────────── INCOMING INSPECTION ─────────── */

const CreateInspectionReadingInput = z.object({
  qualityPlanId: z.string().min(1).openapi({ example: 'plan-uuid' }),
  qualityPlanLineId: z.string().min(1).openapi({ example: 'line-uuid' }),
  serialNumber: z.string().min(1).openapi({ example: 'S/N-001' }),
  actualValue: z.string().nullish().openapi({ example: '25.42' }),
  remarks: z.string().nullish().openapi({ example: 'Scratched surface' }),
}).openapi('CreateInspectionReadingInput')

const CreateIncomingInspectionInput = z.object({
  inspectionNo: z.string().min(1).openapi({ example: 'II-2024-001' }),
  date: z.string().nullish().openapi({ example: '2024-01-15' }),
  supplierName: z.string().min(1).openapi({ example: 'ABC Suppliers' }),
  orderNumber: z.string().nullish().nullable().openapi({ example: 'PO-001' }),
  partNumber: z.string().min(1).openapi({ example: 'PN-1001' }),
  qpRef: z.string().nullish().nullable().openapi({ example: 'QP-001' }),
  unit: z.string().max(50).nullish().nullable().openapi({ example: 'kg' }),
  sourceType: z.enum(['purchase', 'outsourcing']).nullish().nullable(),
  purchaseInwardId: z.string().uuid().nullish().nullable(),
  purchaseInwardLineId: z.string().uuid().nullish().nullable(),
  outsourcingInwardId: z.string().uuid().nullish().nullable(),
  outsourcingInwardLineId: z.string().uuid().nullish().nullable(),
  quantityInspected: z.number().nonnegative().openapi({ example: 100 }),
  quantityAccepted: z.number().nonnegative().nullish().openapi({ example: 95 }),
  quantityRejected: z.number().nonnegative().nullish().openapi({ example: 5 }),
  rejectionReason: z.string().nullish().nullable().openapi({ example: 'Out of tolerance' }),
  inspectedBy: z.string().nullish().nullable().openapi({ example: 'John Doe' }),
  result: z.string().min(1).openapi({ example: 'Accepted' }),
  lines: z.array(CreateInspectionReadingInput).nullish(),
}).openapi('CreateIncomingInspectionInput')

const UpdateIncomingInspectionInput = CreateIncomingInspectionInput.partial().openapi('UpdateIncomingInspectionInput')

/* ─────────── INPROCESS INSPECTION ─────────── */

/* ─────────── INPROCESS INSPECTION ─────────── */

const CreateInprocessInspectionInput = z.object({
  inspectionNo: z.string().min(1).openapi({ example: 'IP-2024-001' }),
  date: z.string().nullish().openapi({ example: '2024-02-10' }),
  routeCardNo: z.string().nullish().openapi({ example: 'RC-001' }),
  operationDetail: z.string().nullish().openapi({ example: 'Turning Operation' }),
  partNumber: z.string().nullish().openapi({ example: 'PN-1001' }),
  qpRef: z.string().nullish().openapi({ example: 'QP-001' }),
  batchId: z.string().nullish().openapi({ example: 'batch-uuid' }),
  batchNumber: z.string().nullish().openapi({ example: 'BT-25-0001' }),
  workOrderId: z.string().uuid().nullish().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  quantityChecked: z.number().nonnegative().nullish().openapi({ example: 50 }),
  quantityAccepted: z.number().nonnegative().nullish().openapi({ example: 48 }),
  quantityRejected: z.number().nonnegative().nullish().openapi({ example: 2 }),
  rejectionReason: z.string().nullish().openapi({ example: 'Surface finish' }),
  inspectedBy: z.string().nullish().openapi({ example: 'Jane Doe' }),
  customerName: z.string().nullish().openapi({ example: 'Acme Corp' }),
  orderNumber: z.string().nullish().openapi({ example: 'WO-2024-001' }),
  result: z.string().nullish().openapi({ example: 'Accepted' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  status: z.enum(['Draft', 'Completed']).nullish().openapi({ example: 'Draft' }),
  lines: z.array(CreateInspectionReadingInput).nullish(),
}).openapi('CreateInprocessInspectionInput')

const UpdateInprocessInspectionInput = CreateInprocessInspectionInput.partial().openapi('UpdateInprocessInspectionInput')

/* ─────────── FINAL INSPECTION ─────────── */

const CreateFinalInspectionInput = z.object({
  inspectionNo: z.string().min(1).openapi({ example: 'FI-2024-001' }),
  date: z.string().nullish().openapi({ example: '2024-03-01' }),
  workOrderBatchNumber: z.string().min(1).openapi({ example: 'WO-2024-001' }),
  workOrderId: z.string().uuid().nullish().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  partNumber: z.string().nullish().openapi({ example: 'PN-1001' }),
  qpRef: z.string().nullish().openapi({ example: 'QP-001' }),
  quantityInspected: z.number().positive().nullish().openapi({ example: 50 }),
  quantityAccepted: z.number().nonnegative().nullish().openapi({ example: 50 }),
  quantityRejected: z.number().nonnegative().nullish().openapi({ example: 0 }),
  rejectionReason: z.string().nullish().openapi({ example: 'N/A' }),
  inspectedBy: z.string().nullish().openapi({ example: 'Quality Team' }),
  customerName: z.string().nullish().openapi({ example: 'Acme Corp' }),
  orderNumber: z.string().nullish().openapi({ example: 'WO-2024-001' }),
  result: z.string().nullish().openapi({ example: 'Pass' }),
  revision: z.string().nullish().openapi({ example: 'A' }),
  status: z.enum(['Draft', 'Completed']).nullish().openapi({ example: 'Draft' }),
  lines: z.array(CreateInspectionReadingInput).nullish(),
}).openapi('CreateFinalInspectionInput')

const UpdateFinalInspectionInput = CreateFinalInspectionInput.partial().openapi('UpdateFinalInspectionInput')

/* ─────────── FG CREDIT ─────────── */

const UpdateFGCreditInput = z.object({
  quantityCredited: z.number().int().positive().nullish().openapi({ example: 50 }),
  remarks: z.string().nullish().openapi({ example: 'Rework done and moved' }),
  status: z.enum(['Draft', 'Credited', 'Verified', 'Invoiced', 'Cancelled']).nullish().openapi({ example: 'Verified' }),
  invoiceId: z.string().uuid().nullish(),
}).openapi('UpdateFGCreditInput')

/* ─────────── FAI REPORT (AS9102 Rev C) ─────────── */

const FAIIndexPartSchema = z.object({
  id: z.string().uuid().nullish(),
  indexNo: z.number().int().nullish(),
  partNumber: z.string().nullish().nullable(),
  partName: z.string().nullish().nullable(),
  serialNumber: z.string().nullish().nullable(),
  fairIdentifier: z.string().nullish().nullable(),
  comments: z.string().nullish().nullable(),
})

const FAIMaterialProcessSchema = z.object({
  id: z.string().uuid().nullish(),
  lineNo: z.number().int().nullish(),
  materialProcessName: z.string().nullish().nullable(),
  specRevNumber: z.string().nullish().nullable(),
  supplierName: z.string().nullish().nullable(),
  supplierCode: z.string().nullish().nullable(),
  certOfConformanceNo: z.string().nullish().nullable(),
  functionalTestReq: z.boolean().nullish().nullable(),
})

const FAILineSchema = z.object({
  id: z.string().uuid().nullish(),
  charNo: z.union([z.number().int(), z.string().max(100)]).nullish(),
  serialNumber: z.string().max(255).nullish().nullable(),
  referenceLocation: z.string().nullish().nullable(),
  characteristicDesignator: z.string().nullish().nullable(),
  engineeringRequirement: z.string().nullish().nullable(),
  upperTol: z.string().nullish().nullable(),
  lowerTol: z.string().nullish().nullable(),
  actualData: z.string().nullish().nullable(),
  result: z.string().nullish().nullable(),
  inspectionMethod: z.string().nullish().nullable(),
})

const CreateFAIReportInput = z.object({
  productNumber: z.string().nullish().nullable(),
  productName: z.string().nullish().nullable(),
  batchNumber: z.string().nullish().nullable(),
  serialNumber: z.string().nullish().nullable(),
  fairIdentifier: z.string().nullish().nullable(),
  productRevision: z.string().nullish().nullable(),
  drawingNumber: z.string().nullish().nullable(),
  drawingRev: z.string().nullish().nullable(),
  crossRefEco: z.string().nullish().nullable(),
  manufacturingOrg: z.string().nullish().nullable(),
  poNumber: z.string().nullish().nullable(),
  detailAssyFai: z.enum(['detail', 'assy']).nullish().nullable(),
  materialType: z.string().nullish().nullable(),
  customerName: z.string().nullish().nullable(),
  reasonForFai: z.string().nullish().nullable(),
  programProject: z.string().nullish().nullable(),
  preparedByName: z.string().nullish().nullable(),
  preparedByDate: z.string().nullish().nullable(),
  reviewedByName: z.string().nullish().nullable(),
  reviewedByDate: z.string().nullish().nullable(),
  customerApprovedName: z.string().nullish().nullable(),
  customerApprovedDate: z.string().nullish().nullable(),
  status: z.enum(['draft', 'step1_complete', 'step2_complete', 'step3_complete', 'submitted', 'approved']).nullish(),
  indexParts: z.array(FAIIndexPartSchema).nullish(),
  materialProcesses: z.array(FAIMaterialProcessSchema).nullish(),
  characteristics: z.array(FAILineSchema).nullish(),
}).openapi('CreateFAIReportInput')

const UpdateFAIReportInput = CreateFAIReportInput.partial().openapi('UpdateFAIReportInput')

/* ─────────── DIMENSION REPORT ─────────── */

const CreateDimensionLineInput = z.object({
  featureName: z.string().min(1).openapi({ example: 'Length' }),
  nominalValue: z.string().nullish().openapi({ example: '100.0' }),
  tolerance: z.string().nullish().openapi({ example: '+/-0.2' }),
  actualValue: z.string().nullish().openapi({ example: '100.15' }),
  instrumentUsed: z.string().nullish().openapi({ example: 'Vernier Caliper' }),
  result: z.string().min(1).openapi({ example: 'Pass' }),
}).openapi('CreateDimensionLineInput')

const CreateDimensionReportInput = z.object({
  reportNo: z.string().min(1).openapi({ example: 'DR-2024-001' }),
  date: z.string().nullish().openapi({ example: '2024-05-01' }),
  partNumber: z.string().min(1).openapi({ example: 'PN-1001' }),
  linkedInspectionType: z.string().min(1).openapi({ example: 'Final Inspection' }),
  linkedInspectionNo: z.string().nullish().openapi({ example: 'FI-2024-001' }),
  measuredBy: z.string().nullish().openapi({ example: 'Technician' }),
  overallResult: z.string().min(1).openapi({ example: 'Pass' }),
  remarks: z.string().nullish().openapi({ example: 'All dimensions OK' }),
  lines: z.array(CreateDimensionLineInput).nullish(),
}).openapi('CreateDimensionReportInput')

const UpdateDimensionReportInput = CreateDimensionReportInput.partial().openapi('UpdateDimensionReportInput')

/* ─────────── INSTRUMENT ─────────── */

const CreateInstrumentInput = z.object({
  instrumentId: z.string().min(1).openapi({ example: 'INS-001' }),
  instrumentName: z.string().min(1).openapi({ example: 'Digital Vernier Caliper' }),
  makeModel: z.string().nullish().nullable().openapi({ example: 'Mitutoyo 500-196' }),
  range: z.string().nullish().nullable().openapi({ example: '0-150mm' }),
  leastCount: z.string().nullish().nullable().openapi({ example: '0.01mm' }),
  calibrationFrequency: z.string().nullish().nullable().openapi({ example: '6 Months' }),
  acceptableError: z.string().nullish().nullable().openapi({ example: '±0.02mm' }),
  dateOfPurchase: z.string().nullish().nullable().openapi({ example: '2024-03-15' }),
  location: z.string().nullish().nullable().openapi({ example: 'Quality Lab - Shelf A' }),
  remarks: z.string().nullish().nullable().openapi({ example: 'New instrument' }),
}).openapi('CreateInstrumentInput')

const UpdateInstrumentInput = CreateInstrumentInput.partial().openapi('UpdateInstrumentInput')

/* ─────────── CALIBRATION PLAN ─────────── */

const CreateCalibrationPlanInput = z.object({
  calibrationId: z.string().min(1).openapi({ example: 'CAL-2024-001' }),
  instrumentId: z.string().min(1).openapi({ example: 'INS-001' }),
  instrumentName: z.string().min(1).openapi({ example: 'Vernier Caliper' }),
  agency: z.string().nullish().nullable().openapi({ example: 'NABL Lab' }),
  frequency: z.string().min(1).openapi({ example: '6 Months' }),
  lastCalibrationDate: z.string().nullish().nullable().openapi({ example: '2024-01-01' }),
  nextDueDate: z.string().nullish().nullable().openapi({ example: '2024-07-01' }),
  certNo: z.string().nullish().nullable().openapi({ example: 'CERT-001' }),
  status: z.string().min(1).openapi({ example: 'Active' }),
  remarks: z.string().nullish().nullable().openapi({ example: 'On schedule' }),
}).openapi('CreateCalibrationPlanInput')

const UpdateCalibrationPlanInput = CreateCalibrationPlanInput.partial().openapi('UpdateCalibrationPlanInput')

const CreateCalibrationHistoryInput = z.object({
  calibrationDate: z.string().min(1).openapi({ example: '2026-08-19' }),
  certNo: z.string().nullish().nullable().openapi({ example: 'CERT-101' }),
  remarks: z.string().nullish().nullable().openapi({ example: 'Calibrated at NABL lab' }),
  certificateUrl: z.string().nullish().nullable().openapi({ example: '/uploads/abc.pdf' }),
  certificateFileName: z.string().nullish().nullable().openapi({ example: 'certificate.pdf' }),
}).openapi('CreateCalibrationHistoryInput')

/* ─────────── PREVENTIVE ACTION ─────────── */

const CreatePreventiveActionInput = z.object({
  teamMember: z.string().nullish().nullable().openapi({ example: 'John Doe' }),
  whatToChange: z.string().nullish().nullable().openapi({ example: 'Update inspection checklist' }),
  targetDate: z.string().nullish().nullable().openapi({ example: '2026-09-15' }),
  remarks: z.string().nullish().nullable().openapi({ example: 'Checklist updated and deployed' }),
  status: z.enum(['pending', 'done']).nullish().openapi({ example: 'pending' }),
  doneDate: z.string().nullish().nullable().openapi({ example: '2026-09-10' }),
}).openapi('CreatePreventiveActionInput')

const UpdatePreventiveActionInput = CreatePreventiveActionInput.partial().openapi('UpdatePreventiveActionInput')

/* ─────────── NON-CONFORMANCE REPORT ─────────── */

const CreateNonConformanceReportInput = z.object({
  ncNumber: z.string().nullish().openapi({ example: 'NCR-2026-001' }),
  source: z.enum(['incoming_inspection', 'inprocess_inspection', 'final_inspection', 'customer_complaint']).openapi({ example: 'incoming_inspection' }),
  sourceReferenceId: z.string().uuid().nullish().nullable().openapi({ example: 'uuid' }),
  sourceReferenceNo: z.string().nullish().nullable().openapi({ example: 'II-001' }),
  partNumber: z.string().nullish().nullable().openapi({ example: 'PN-1001' }),
  partName: z.string().nullish().nullable().openapi({ example: 'Bracket' }),
  batchNumber: z.string().nullish().nullable().openapi({ example: 'BT-001' }),
  workOrderId: z.string().uuid().nullish().nullable().openapi({ example: 'uuid' }),
  description: z.string().min(1).openapi({ example: 'Outer diameter out of tolerance on 2 of 3 samples' }),
  severity: z.enum(['minor', 'major', 'critical']).openapi({ example: 'major' }),
  disposition: z.enum(['pending', 'use_as_is', 'rework', 'scrap', 'return_to_vendor']).nullish().openapi({ example: 'pending' }),
  dispositionApprovedBy: z.string().nullish().nullable().openapi({ example: 'Jane Smith' }),
  dispositionDate: z.string().nullish().nullable().openapi({ example: '2026-08-22' }),
  dispositionRemarks: z.string().nullish().nullable().openapi({ example: 'Rework by machining' }),
  rootCause: z.string().nullish().nullable().openapi({ example: 'Tool wear caused diameter increase' }),
  rootCausePdf: z.string().nullish().nullable().openapi({ example: 'https://...' }),
  rootCausePdfName: z.string().nullish().nullable().openapi({ example: 'root-cause-report.pdf' }),
  status: z.enum(['open', 'disposition_pending', 'capa_pending', 'closed']).nullish().openapi({ example: 'open' }),
  raisedBy: z.string().nullish().nullable().openapi({ example: 'John Doe' }),
  raisedDate: z.string().nullish().nullable().openapi({ example: '2026-08-21' }),
  preventiveActions: z.array(CreatePreventiveActionInput.partial()).nullish(),
}).openapi('CreateNonConformanceReportInput')

const UpdateNonConformanceReportInput = CreateNonConformanceReportInput.partial().openapi('UpdateNonConformanceReportInput')

/* ─────────── CAPA RECORD ─────────── */

const CreateCAPARecordInput = z.object({
  correctiveAction: z.string().nullish().nullable().openapi({ example: 'Replace worn tool' }),
  preventiveAction: z.string().nullish().nullable().openapi({ example: 'Add tool wear monitoring' }),
  owner: z.string().nullish().nullable().openapi({ example: 'John Doe' }),
  dueDate: z.string().nullish().nullable().openapi({ example: '2026-09-21' }),
  status: z.enum(['open', 'in_progress', 'verified', 'closed']).nullish().openapi({ example: 'open' }),
  effectivenessVerifiedBy: z.string().nullish().nullable().openapi({ example: 'QA Lead' }),
  effectivenessVerifiedDate: z.string().nullish().nullable().openapi({ example: '2026-10-01' }),
  effectivenessRemarks: z.string().nullish().nullable().openapi({ example: 'Verified on next 5 batches' }),
}).openapi('CreateCAPARecordInput')

const UpdateCAPARecordInput = CreateCAPARecordInput.partial().openapi('UpdateCAPARecordInput')

/* ─────────── CUSTOMER COMPLAINT ─────────── */

const CreateCustomerComplaintInput = z.object({
  complaintNumber: z.string().nullish().openapi({ example: 'CC-2026-001' }),
  customerId: z.string().uuid().openapi({ example: 'uuid' }),
  customerName: z.string().nullish().nullable().openapi({ example: 'ABC Corp' }),
  saleInvoiceId: z.string().uuid().nullish().nullable().openapi({ example: 'uuid' }),
  workOrderId: z.string().uuid().nullish().nullable().openapi({ example: 'uuid' }),
  batchNumber: z.string().nullish().nullable().openapi({ example: 'BATCH-001' }),
  partNumber: z.string().min(1).openapi({ example: 'PN-1001' }),
  partName: z.string().nullish().nullable().openapi({ example: 'Bracket' }),
  complaintDate: z.string().min(1).openapi({ example: '2026-08-21' }),
  complaintMode: z.enum(['email', 'call', 'portal', 'other']).openapi({ example: 'email' }),
  description: z.string().min(1).openapi({ example: 'Customer reported surface defects on received parts' }),
  severity: z.enum(['minor', 'major', 'critical']).openapi({ example: 'major' }),
  rmaRequired: z.boolean().nullish().openapi({ example: true }),
  rmaNumber: z.string().nullish().nullable().openapi({ example: 'RMA-2026-001' }),
  status: z.enum(['open', 'under_investigation', 'ncr_raised', 'resolved', 'closed']).nullish().openapi({ example: 'open' }),
  approvedRemarks: z.string().nullish().nullable().openapi({ example: 'Approved after review' }),
  approvedBy: z.string().nullish().nullable().openapi({ example: 'Sanjay M' }),
  approvedDate: z.string().nullish().nullable().openapi({ example: '2026-09-02' }),
  ncrId: z.string().uuid().nullish().nullable().openapi({ example: 'uuid' }),
  preventiveActions: z.array(CreatePreventiveActionInput.partial()).nullish(),
}).openapi('CreateCustomerComplaintInput')

const UpdateCustomerComplaintInput = CreateCustomerComplaintInput.partial().openapi('UpdateCustomerComplaintInput')

/* ─────────── 8D REPORT ─────────── */

const EightDTeamMemberSchema = z.object({
  id: z.string().uuid().nullish(),
  employeeId: z.string().uuid().nullish().nullable(),
  employeeName: z.string().nullish().nullable(),
  role: z.string().nullish().nullable(),
  department: z.string().nullish().nullable(),
})

const EightDIcaActionSchema = z.object({
  id: z.string().uuid().nullish(),
  actionText: z.string().nullish().nullable(),
})

const EightDWhyRowSchema = z.object({
  id: z.string().uuid().nullish(),
  whyText: z.string().nullish().nullable(),
  rootCause: z.string().nullish().nullable(),
})

const EightDCorrectiveActionSchema = z.object({
  id: z.string().uuid().nullish(),
  responsible: z.string().nullish().nullable(),
  action: z.string().nullish().nullable(),
  targetDate: z.string().nullish().nullable(),
  remarks: z.string().nullish().nullable(),
})

const EightDSimilarProcessSchema = z.object({
  id: z.string().uuid().nullish(),
  productId: z.string().uuid().nullish().nullable(),
  productNumber: z.string().nullish().nullable(),
  productName: z.string().nullish().nullable(),
  processName: z.string().nullish().nullable(),
})

const CreateEightDReportInput = z.object({
  productId: z.string().uuid().nullish().nullable(),
  productNumber: z.string().nullish().nullable(),
  productName: z.string().nullish().nullable(),
  customerName: z.string().nullish().nullable(),
  customerPoNumber: z.string().nullish().nullable(),
  dateOfComplaint: z.string().nullish().nullable(),
  targetClosureDate: z.string().nullish().nullable(),
  quantityAffected: z.number().int().nullish().nullable(),
  defectDescription: z.string().nullish().nullable(),
  problemWhere: z.string().nullish().nullable(),
  problemWhen: z.string().nullish().nullable(),
  defectCategory: z.enum(['dimensional', 'visual', 'functional']).nullish().nullable(),
  icaVerifiedBy: z.string().nullish().nullable(),
  icaVerifiedDate: z.string().nullish().nullable(),
  icaEffective: z.boolean().nullish().nullable(),
  occurrenceRootCause: z.string().nullish().nullable(),
  escapeRootCause: z.string().nullish().nullable(),
  actionImplemented: z.boolean().nullish().nullable(),
  actionImplementedDate: z.string().nullish().nullable(),
  effectivenessVerified: z.boolean().nullish().nullable(),
  effectivenessVerifiedDate: z.string().nullish().nullable(),
  controlPlanUpdated: z.boolean().nullish().nullable(),
  controlPlanRevNo: z.string().nullish().nullable(),
  pfmeaUpdated: z.boolean().nullish().nullable(),
  pfmeaRevNo: z.string().nullish().nullable(),
  verifiedBySqe: z.string().nullish().nullable(),
  sqeVerifiedDate: z.string().nullish().nullable(),
  documentsUpdated: z.array(z.string()).nullish().nullable(),
  allSectionsCompleted: z.boolean().nullish().nullable(),
  approvedBy: z.string().nullish().nullable(),
  dateOfClosure: z.string().nullish().nullable(),
  status: z.enum(['draft', 'in_progress', 'pending_verification', 'closed']).nullish(),
  teamMembers: z.array(EightDTeamMemberSchema).nullish(),
  icaActions: z.array(EightDIcaActionSchema).nullish(),
  whyRows: z.array(EightDWhyRowSchema).nullish(),
  correctiveActions: z.array(EightDCorrectiveActionSchema).nullish(),
  similarProcesses: z.array(EightDSimilarProcessSchema).nullish(),
}).openapi('CreateEightDReportInput')

const UpdateEightDReportInput = CreateEightDReportInput.partial().openapi('UpdateEightDReportInput')

const UpdateEightDSectionInput = z.object({
  header: CreateEightDReportInput.partial().nullish(),
  teamMembers: z.array(EightDTeamMemberSchema).nullish(),
  icaActions: z.array(EightDIcaActionSchema).nullish(),
  whyRows: z.array(EightDWhyRowSchema).nullish(),
  correctiveActions: z.array(EightDCorrectiveActionSchema).nullish(),
  similarProcesses: z.array(EightDSimilarProcessSchema).nullish(),
}).openapi('UpdateEightDSectionInput')

module.exports = {
  CreateQualityPlanInput, UpdateQualityPlanInput,
  CreateIncomingInspectionInput, UpdateIncomingInspectionInput,
  CreateInprocessInspectionInput, UpdateInprocessInspectionInput,
  CreateFinalInspectionInput, UpdateFinalInspectionInput,
  UpdateFGCreditInput,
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

