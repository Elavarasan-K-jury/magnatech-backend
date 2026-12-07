const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')

extendZodWithOpenApi(z)

const optionalText = z.string().nullish()
const optionalDate = z.string().nullish()

/* ─────────── DESIGN INPUT REPORT ─────────── */

const DesignInputReportRowInput = z.object({
  section: z.enum(['raw_material', 'construction', 'mechanical', 'electrical', 'adequacy']).openapi({ example: 'raw_material' }),
  slNo: z.string().trim().max(20).nullish().openapi({ example: 'RM-1' }),
  sortOrder: z.number().int().min(0).nullish().openapi({ example: 0 }),
  data: z.record(z.string(), z.any()).default({}).openapi({ example: { item: 'Bobbin', specification: 'ETD29H' } }),
}).openapi('DesignInputReportRowInput')

const CreateDesignInputReportInput = z.object({
  reportNo: z.string().min(1).openapi({ example: 'DIR-001' }),
  reportDate: optionalDate.openapi({ example: '2026-11-30' }),
  projectId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  projectName: optionalText.openapi({ example: 'PL9302007 Transformer' }),
  productId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  productNo: optionalText.openapi({ example: 'TR-40024-4ETD29H-LLC-V2' }),
  productName: optionalText.openapi({ example: 'PL9302007 Transformer' }),
  customerId: z.string().max(100).nullish().openapi({ example: 'CUST-001' }),
  customerName: optionalText.openapi({ example: 'Antigone Solutions Pvt. Ltd.' }),
  customerPn: optionalText.openapi({ example: 'TR-40024-4ETD29H-LLC-V2 Rev 00' }),
  mtPn: optionalText.openapi({ example: 'MTA-19446' }),
  revision: optionalText.openapi({ example: 'Rev 00' }),
  revisionDate: optionalDate.openapi({ example: '2026-11-30' }),
  standard: optionalText.openapi({ example: 'AS9100 Rev D' }),
  logoUrl: optionalText.openapi({ example: '/uploads/logo.png' }),
  summary: optionalText.openapi({ example: 'All functional, electrical, mechanical, thermal, material, regulatory and process inputs have been identified.' }),
  designStage: optionalText.openapi({ example: 'Preliminary Design' }),
  inputSource: optionalText.openapi({ example: 'Customer' }),
  requirementTitle: optionalText.openapi({ example: 'Operating temperature range' }),
  requirementDetails: optionalText.openapi({ example: 'The assembly shall operate from -55 C to +125 C.' }),
  acceptanceCriteria: optionalText.openapi({ example: 'Qualification test report demonstrates operation across the range.' }),
  status: z.enum(['Draft', 'Under Review', 'Approved', 'Rejected']).nullish().openapi({ example: 'Draft' }),
  preparedBy: optionalText.openapi({ example: 'Prem Kumar K' }),
  preparedByUserId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  preparedByDesignation: optionalText.openapi({ example: 'Design Engineer' }),
  reviewedBy: optionalText.openapi({ example: 'Bob Smith' }),
  reviewedByUserId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  reviewedByDesignation: optionalText.openapi({ example: 'Design Manager' }),
  approvedBy: optionalText.openapi({ example: 'Carol Davis' }),
  approvedByUserId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  approvedByDesignation: optionalText.openapi({ example: 'Design Head' }),
  reviewDate: optionalDate.openapi({ example: '2026-12-05' }),
  approvedDate: optionalDate.openapi({ example: '2026-12-05' }),
  remarks: optionalText.openapi({ example: 'Derived from customer specification CS-104.' }),
  rows: z.array(DesignInputReportRowInput).max(1000).optional().openapi({ description: 'Dynamic section rows' }),
}).openapi('CreateDesignInputReportInput')

const UpdateDesignInputReportInput = CreateDesignInputReportInput.partial().openapi('UpdateDesignInputReportInput')

const DesignInputReportWorkflowInput = z.object({
  comments: z.string().max(4000).nullish().openapi({ example: 'Inputs verified against customer specification.' }),
}).openapi('DesignInputReportWorkflowInput')

/* ─────────── DESIGN PLAN REVIEW ─────────── */

const DesignPlanReviewRowInput = z.object({
  section: z.enum(['activity_plan', 'review_minutes']).openapi({ example: 'activity_plan' }),
  slNo: z.string().trim().max(20).nullish().openapi({ example: '1' }),
  sortOrder: z.number().int().min(0).nullish().openapi({ example: 0 }),
  data: z.record(z.string(), z.any()).default({}).openapi({ example: { activity: 'Review customer inputs' } }),
}).openapi('DesignPlanReviewRowInput')

const CreateDesignPlanReviewInput = z.object({
  reviewNo: z.string().min(1).openapi({ example: 'DPR-001' }),
  reviewDate: optionalDate.openapi({ example: '2026-12-04' }),
  projectId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  projectName: optionalText.openapi({ example: 'PL9302007 Transformer' }),
  productId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  productNo: optionalText.openapi({ example: 'TR-40024-4ETD29H-LLC-V2' }),
  productName: optionalText.openapi({ example: 'PL9302007 Transformer' }),
  customerId: z.string().max(100).nullish().openapi({ example: 'CUST-001' }),
  customerName: optionalText.openapi({ example: 'Antigone Solutions Pvt. Ltd.' }),
  customerPn: optionalText.openapi({ example: 'TR-40024-4ETD29H-LLC-V2 Rev 00' }),
  mtPn: optionalText.openapi({ example: 'MTA-19446' }),
  revision: optionalText.openapi({ example: '00' }),
  revisionDate: optionalDate.openapi({ example: '2026-12-04' }),
  standard: optionalText.openapi({ example: 'AS9100 Rev D' }),
  logoUrl: optionalText.openapi({ example: '/uploads/logo.png' }),
  designStage: optionalText.openapi({ example: 'Design Development' }),
  status: z.enum(['Draft', 'Under Review', 'Pending Approval', 'Approved']).nullish().openapi({ example: 'Draft' }),
  preparedBy: optionalText.openapi({ example: 'Prem Kumar K' }),
  preparedByUserId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  preparedByDesignation: optionalText.openapi({ example: 'Design Engineer' }),
  reviewedBy: optionalText.openapi({ example: 'Bob Smith' }),
  reviewedByUserId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  reviewedByDesignation: optionalText.openapi({ example: 'Design Manager' }),
  approvedBy: optionalText.openapi({ example: 'Carol Davis' }),
  approvedByUserId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  approvedByDesignation: optionalText.openapi({ example: 'Design Head' }),
  approvedDate: optionalDate.openapi({ example: '2026-12-04' }),
  remarks: optionalText.openapi({ example: 'Customer requirements reviewed.' }),
  rows: z.array(DesignPlanReviewRowInput).max(1000).optional().openapi({ description: 'Activity plan and review minute rows' }),
}).openapi('CreateDesignPlanReviewInput')

const UpdateDesignPlanReviewInput = CreateDesignPlanReviewInput.partial().openapi('UpdateDesignPlanReviewInput')

const DesignPlanReviewWorkflowInput = z.object({
  comments: z.string().max(4000).nullish().openapi({ example: 'Plan activities verified.' }),
  reviewDate: optionalDate.openapi({ example: '2026-12-04' }),
  approvedDate: optionalDate.openapi({ example: '2026-12-04' }),
}).openapi('DesignPlanReviewWorkflowInput')

/* ─────────── DESIGN OUTPUT DOCUMENT ─────────── */

const DesignOutputDocumentRowInput = z.object({
  slNo: z.string().trim().max(20).nullish().openapi({ example: '1' }),
  sortOrder: z.number().int().min(0).nullish().openapi({ example: 0 }),
  moduleKey: z.string().max(100).nullish().openapi({ example: 'design.design_input_report' }),
  documentTitle: z.string().trim().min(1).max(250).openapi({ example: 'Design Input Report' }),
  documentNo: z.string().trim().max(150).nullish().openapi({ example: 'MT/DD/QF-03' }),
  revision: optionalText.openapi({ example: 'Rev 00' }),
  documentDate: optionalDate.openapi({ example: '2026-05-29' }),
  remarks: optionalText.openapi({ example: 'AS9100 Cl.8.3.3 — Input requirements' }),
}).openapi('DesignOutputDocumentRowInput')

const CreateDesignOutputDocumentInput = z.object({
  documentNo: z.string().min(1).openapi({ example: 'MT/DD/QF-04' }),
  documentTitle: z.string().min(1).openapi({ example: 'Design & Development Output Document List' }),
  documentType: optionalText.openapi({ example: 'List' }),
  projectId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  projectName: optionalText.openapi({ example: 'PL9302007 Transformer' }),
  productId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  productNo: optionalText.openapi({ example: 'TR-40024-4ETD29H-LLC-V2' }),
  productName: optionalText.openapi({ example: 'PL9302007 Transformer' }),
  customerId: optionalText.openapi({ example: 'CUST-001' }),
  customerName: optionalText.openapi({ example: 'Antigone Solutions Pvt. Ltd.' }),
  customerPn: optionalText.openapi({ example: 'TR-40024-4ETD29H-LLC-V2 Rev 00' }),
  mtPn: optionalText.openapi({ example: 'MTA-19446' }),
  revision: optionalText.openapi({ example: 'Rev 00' }),
  issueDate: optionalDate.openapi({ example: '2026-05-29' }),
  standard: optionalText.openapi({ example: 'AS9100 Rev D' }),
  logoUrl: optionalText.openapi({ example: '/uploads/logo.png' }),
  summary: optionalText.openapi({ example: 'Design output documents verified against design inputs.' }),
  status: z.enum(['Draft', 'Under Review', 'Pending Approval', 'Approved', 'Released', 'Obsolete']).nullish().openapi({ example: 'Draft' }),
  preparedBy: optionalText.openapi({ example: 'Prem Kumar K' }),
  preparedByUserId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  preparedByDesignation: optionalText.openapi({ example: 'Design Engineer' }),
  reviewedBy: optionalText.openapi({ example: 'Design Manager' }),
  reviewedByUserId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  reviewedByDesignation: optionalText.openapi({ example: 'Design Manager' }),
  approvedBy: optionalText.openapi({ example: 'Design Head' }),
  approvedByUserId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  approvedByDesignation: optionalText.openapi({ example: 'Design Head' }),
  reviewDate: optionalDate.openapi({ example: '2026-05-29' }),
  approvedDate: optionalDate.openapi({ example: '2026-05-29' }),
  fileUrl: optionalText.openapi({ example: 'https://files/example.pdf' }),
  fileName: optionalText.openapi({ example: 'output-list.pdf' }),
  description: optionalText.openapi({ example: 'Design output document list.' }),
  remarks: optionalText.openapi({ example: 'Supersedes revision Z.' }),
  rows: z.array(DesignOutputDocumentRowInput).max(500).optional().openapi({ description: 'Output document rows' }),
}).openapi('CreateDesignOutputDocumentInput')

const UpdateDesignOutputDocumentInput = CreateDesignOutputDocumentInput.partial().openapi('UpdateDesignOutputDocumentInput')

const DesignOutputDocumentWorkflowInput = z.object({
  comments: z.string().max(4000).nullish().openapi({ example: 'Output documents verified.' }),
}).openapi('DesignOutputDocumentWorkflowInput')

module.exports = {
  CreateDesignInputReportInput,
  UpdateDesignInputReportInput,
  DesignInputReportWorkflowInput,
  CreateDesignPlanReviewInput,
  UpdateDesignPlanReviewInput,
  DesignPlanReviewWorkflowInput,
  CreateDesignOutputDocumentInput,
  UpdateDesignOutputDocumentInput,
  DesignOutputDocumentWorkflowInput,
}
