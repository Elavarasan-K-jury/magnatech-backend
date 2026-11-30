const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')

extendZodWithOpenApi(z)

const optionalText = z.string().nullish()
const optionalDate = z.string().nullish()

/* ─────────── DESIGN INPUT REPORT ─────────── */

const CreateDesignInputReportInput = z.object({
  reportNo: z.string().min(1).openapi({ example: 'DIR-2026-001' }),
  reportDate: optionalDate.openapi({ example: '2026-11-28' }),
  projectId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  projectName: optionalText.openapi({ example: 'New Actuator Program' }),
  productId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  productNo: optionalText.openapi({ example: 'PRD-1003' }),
  productName: optionalText.openapi({ example: 'Rudder Actuator Bracket' }),
  customerName: optionalText.openapi({ example: 'Acme Aerospace' }),
  designStage: optionalText.openapi({ example: 'Preliminary Design' }),
  inputSource: optionalText.openapi({ example: 'Customer' }),
  requirementTitle: optionalText.openapi({ example: 'Operating temperature range' }),
  requirementDetails: optionalText.openapi({ example: 'The assembly shall operate from -55 C to +125 C.' }),
  acceptanceCriteria: optionalText.openapi({ example: 'Qualification test report demonstrates operation across the range.' }),
  status: z.enum(['Draft', 'Under Review', 'Approved', 'Rejected']).nullish().openapi({ example: 'Draft' }),
  preparedBy: optionalText.openapi({ example: 'Alice Johnson' }),
  reviewedBy: optionalText.openapi({ example: 'Bob Smith' }),
  approvedBy: optionalText.openapi({ example: 'Carol Davis' }),
  reviewDate: optionalDate.openapi({ example: '2026-12-05' }),
  remarks: optionalText.openapi({ example: 'Derived from customer specification CS-104.' }),
}).openapi('CreateDesignInputReportInput')

const UpdateDesignInputReportInput = CreateDesignInputReportInput.partial().openapi('UpdateDesignInputReportInput')

/* ─────────── DESIGN PLAN REVIEW ─────────── */

const CreateDesignPlanReviewInput = z.object({
  reviewNo: z.string().min(1).openapi({ example: 'DPR-2026-001' }),
  reviewDate: optionalDate.openapi({ example: '2026-11-28' }),
  planReference: optionalText.openapi({ example: 'DDP-2026-001' }),
  projectId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  projectName: optionalText.openapi({ example: 'New Actuator Program' }),
  productId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  productNo: optionalText.openapi({ example: 'PRD-1003' }),
  productName: optionalText.openapi({ example: 'Rudder Actuator Bracket' }),
  designStage: optionalText.openapi({ example: 'Critical Design Review' }),
  plannedActivities: optionalText.openapi({ example: 'Complete tolerance stack-up, finalize material selection.' }),
  reviewAgenda: optionalText.openapi({ example: 'Review design outputs against design inputs.' }),
  participants: optionalText.openapi({ example: 'Design, Quality, Manufacturing, Customer' }),
  reviewFindings: optionalText.openapi({ example: 'All inputs traced; one action raised for bearing life.' }),
  decisions: optionalText.openapi({ example: 'Proceed to prototype build.' }),
  actionItems: optionalText.openapi({ example: 'Update bearing calculation and resubmit.' }),
  nextReviewDate: optionalDate.openapi({ example: '2026-12-12' }),
  status: z.enum(['Planned', 'In Review', 'Approved', 'Rejected', 'Closed']).nullish().openapi({ example: 'Planned' }),
  preparedBy: optionalText.openapi({ example: 'Alice Johnson' }),
  reviewedBy: optionalText.openapi({ example: 'Bob Smith' }),
  approvedBy: optionalText.openapi({ example: 'Carol Davis' }),
  remarks: optionalText.openapi({ example: 'Customer representative attended remotely.' }),
}).openapi('CreateDesignPlanReviewInput')

const UpdateDesignPlanReviewInput = CreateDesignPlanReviewInput.partial().openapi('UpdateDesignPlanReviewInput')

/* ─────────── DESIGN OUTPUT DOCUMENT ─────────── */

const CreateDesignOutputDocumentInput = z.object({
  documentNo: z.string().min(1).openapi({ example: 'DOD-2026-001' }),
  documentTitle: z.string().min(1).openapi({ example: 'Rudder Actuator Bracket Drawing' }),
  documentType: optionalText.openapi({ example: 'Drawing' }),
  projectId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  projectName: optionalText.openapi({ example: 'New Actuator Program' }),
  productId: z.string().uuid().nullish().openapi({ example: 'uuid' }),
  productNo: optionalText.openapi({ example: 'PRD-1003' }),
  productName: optionalText.openapi({ example: 'Rudder Actuator Bracket' }),
  revision: optionalText.openapi({ example: 'A' }),
  issueDate: optionalDate.openapi({ example: '2026-11-28' }),
  status: z.enum(['Draft', 'Released', 'Obsolete']).nullish().openapi({ example: 'Draft' }),
  preparedBy: optionalText.openapi({ example: 'Alice Johnson' }),
  checkedBy: optionalText.openapi({ example: 'Bob Smith' }),
  approvedBy: optionalText.openapi({ example: 'Carol Davis' }),
  fileUrl: optionalText.openapi({ example: 'https://files/example.pdf' }),
  fileName: optionalText.openapi({ example: 'rudder-bracket-rev-a.pdf' }),
  description: optionalText.openapi({ example: 'Released drawing for prototype build.' }),
  remarks: optionalText.openapi({ example: 'Supersedes revision Z.' }),
}).openapi('CreateDesignOutputDocumentInput')

const UpdateDesignOutputDocumentInput = CreateDesignOutputDocumentInput.partial().openapi('UpdateDesignOutputDocumentInput')

module.exports = {
  CreateDesignInputReportInput,
  UpdateDesignInputReportInput,
  CreateDesignPlanReviewInput,
  UpdateDesignPlanReviewInput,
  CreateDesignOutputDocumentInput,
  UpdateDesignOutputDocumentInput,
}
