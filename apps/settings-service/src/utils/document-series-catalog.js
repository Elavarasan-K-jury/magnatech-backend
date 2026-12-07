'use strict'

const DOCUMENT_SERIES_CATALOG = [
  { moduleKey: 'material.material_issue_direct', moduleName: 'Material Issue - Direct', section: 'Material', prefix: 'MI', number: '001' },
  { moduleKey: 'material.rm_picklist', moduleName: 'Material Issue - RM Picklist / Delivery Challan', section: 'Material', prefix: 'RM-PL-OS', number: '001' },
  { moduleKey: 'material.purchase_order', moduleName: 'Purchase Order', section: 'Material', prefix: 'PO', number: '001' },
  { moduleKey: 'material.material_inward', moduleName: 'Material Inward', section: 'Material', prefix: 'MIN', number: '001' },
  { moduleKey: 'material.material_returned', moduleName: 'Material Returned', section: 'Material', prefix: 'MRN', number: '001' },
  { moduleKey: 'material.rejection_return', moduleName: 'Rejection Return', section: 'Material', prefix: 'RR', number: '001' },
  { moduleKey: 'material.outsourcing_order', moduleName: 'Outsourcing Order', section: 'Material', prefix: 'OS', number: '001' },
  { moduleKey: 'material.outsourcing_inward', moduleName: 'Outsourcing Inward', section: 'Material', prefix: 'OS-IN', number: '001' },
  { moduleKey: 'production.route_card', moduleName: 'Route Card', section: 'Production', prefix: 'RC', number: '001' },
  { moduleKey: 'production.material_requisition', moduleName: 'Material Requisition', section: 'Production', prefix: 'MRQ', number: '001' },
  { moduleKey: 'production.material_returned_note', moduleName: 'Material Returned Note', section: 'Production', prefix: 'PRN', number: '001' },
  { moduleKey: 'quality.fai_report', moduleName: 'FAI Report', section: 'Quality', prefix: 'FAI', number: '001' },
  { moduleKey: 'quality.eight_d_report', moduleName: '8D Report', section: 'Quality', prefix: '8D', number: '001' },
  { moduleKey: 'quality.dimension_report', moduleName: 'Dimension Report', section: 'Quality', prefix: 'DR', number: '001' },
  { moduleKey: 'quality.traceability', moduleName: 'Traceability Report', section: 'Quality', prefix: 'TRC', number: '001' },
  { moduleKey: 'engineering.part_detail', moduleName: 'Part Detail', section: 'Engineering', prefix: 'PD', number: '001' },
  { moduleKey: 'engineering.product_detail', moduleName: 'Product Detail', section: 'Engineering', prefix: 'PRD', number: '001' },
  { moduleKey: 'engineering.bom', moduleName: 'BOM', section: 'Engineering', prefix: 'BOM', number: '001' },
  { moduleKey: 'sales.sale_invoice', moduleName: 'Sale Invoice', section: 'Sales', prefix: 'INV', number: '001' },
  { moduleKey: 'design.design_input_report', moduleName: 'Design Input Report', section: 'Design', prefix: 'DIR', number: '001' },
  { moduleKey: 'design.design_plan_review', moduleName: 'Design Development Plan Review', section: 'Design', prefix: 'DPR', number: '001' },
  { moduleKey: 'design.design_output_document', moduleName: 'Design Development Output Document List', section: 'Design', prefix: 'MT/DD/QF', number: '04' },
  { moduleKey: 'design.design_verification_report', moduleName: 'Design Verification Report', section: 'Design', prefix: 'MT/DD/QF', number: '05' },
  { moduleKey: 'design.engineering_change_proposal', moduleName: 'Engineering Change Proposal & Note', section: 'Design', prefix: 'MT/DD/QF', number: '07' },
  { moduleKey: 'design.configuration_management_sheet', moduleName: 'Configuration Management Sheet', section: 'Design', prefix: 'MT/DD/QF', number: '08' },
  { moduleKey: 'design.process_fmea', moduleName: 'Process FMEA', section: 'Design', prefix: 'MT/DD/QF', number: '09' },
  { moduleKey: 'design.process_control_plan', moduleName: 'Process Control Plan', section: 'Design', prefix: 'MT/DD/QF', number: '12' },
  { moduleKey: 'design.design_fmea', moduleName: 'Design Failure Mode & Effect Analysis', section: 'Design', prefix: 'MT/DD/QF', number: '14' },
  { moduleKey: 'design.process_flow_diagram', moduleName: 'Process Flow diagram', section: 'Design', prefix: 'MT/DD/QF', number: '15' },
  { moduleKey: 'design.transformer_drawing', moduleName: 'Transformer Drawing', section: 'Design', prefix: 'PL9302007', number: '001' },
  { moduleKey: 'design.temperature_rise_test_data', moduleName: 'Temperature Rise Test Data', section: 'Design', prefix: 'TRT', number: '001' },
  { moduleKey: 'design.work_instruction', moduleName: 'Work Instruction', section: 'Design', prefix: 'MT/DD/QF', number: '18' },
]

const DOCUMENT_SERIES_BY_KEY = new Map(DOCUMENT_SERIES_CATALOG.map((item) => [item.moduleKey, item]))

function cleanPart(value) {
  return String(value || '').trim().replace(/^-+|-+$/g, '')
}

function formatDocumentSeries({ prefix, number, suffix } = {}) {
  return [cleanPart(prefix), cleanPart(number), cleanPart(suffix)].filter(Boolean).join('-')
}

module.exports = { DOCUMENT_SERIES_CATALOG, DOCUMENT_SERIES_BY_KEY, formatDocumentSeries, cleanPart }
