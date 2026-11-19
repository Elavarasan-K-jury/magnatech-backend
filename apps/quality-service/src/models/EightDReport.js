const { DataTypes, Model } = require('sequelize')
const sequelize = require('../config/database')
const { encryptFields } = require('@aerospace/shared-utils')

class EightDReport extends Model {}

EightDReport.init(
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    plantId: { type: DataTypes.UUID, allowNull: false, field: 'plant_id' },
    reportNo: { type: DataTypes.STRING, allowNull: false, field: 'report_no' },
    productId: { type: DataTypes.UUID, allowNull: true, field: 'product_id' },
    productNumber: { type: DataTypes.STRING, allowNull: true, field: 'product_number' },
    productName: { type: DataTypes.STRING(500), allowNull: true, field: 'product_name' },
    customerName: { type: DataTypes.STRING(500), allowNull: true, field: 'customer_name' },
    customerPoNumber: { type: DataTypes.STRING(100), allowNull: true, field: 'customer_po_number' },
    dateOfComplaint: { type: DataTypes.DATEONLY, allowNull: true, field: 'date_of_complaint' },
    targetClosureDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'target_closure_date' },
    quantityAffected: { type: DataTypes.INTEGER, allowNull: true, field: 'quantity_affected' },
    defectDescription: { type: DataTypes.TEXT, allowNull: true, field: 'defect_description' },
    defectCategory: { type: DataTypes.ENUM('dimensional', 'visual', 'functional'), allowNull: true, field: 'defect_category' },

    /* D2 problem details */
    problemWhere: { type: DataTypes.TEXT, allowNull: true, field: 'problem_where' },
    problemWhen: { type: DataTypes.DATEONLY, allowNull: true, field: 'problem_when' },

    /* D3 fixed */
    icaVerifiedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'ica_verified_by' },
    icaVerifiedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'ica_verified_date' },
    icaEffective: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: false, field: 'ica_effective' },

    /* D4 fixed */
    occurrenceRootCause: { type: DataTypes.TEXT, allowNull: true, field: 'occurrence_root_cause' },
    escapeRootCause: { type: DataTypes.TEXT, allowNull: true, field: 'escape_root_cause' },

    /* D6 fixed */
    actionImplemented: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: false, field: 'action_implemented' },
    actionImplementedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'action_implemented_date' },
    effectivenessVerified: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: false, field: 'effectiveness_verified' },
    effectivenessVerifiedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'effectiveness_verified_date' },
    controlPlanUpdated: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: false, field: 'control_plan_updated' },
    controlPlanRevNo: { type: DataTypes.STRING(100), allowNull: true, field: 'control_plan_rev_no' },
    pfmeaUpdated: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: false, field: 'pfmea_updated' },
    pfmeaRevNo: { type: DataTypes.STRING(100), allowNull: true, field: 'pfmea_rev_no' },
    verifiedBySqe: { type: DataTypes.STRING(500), allowNull: true, field: 'verified_by_sqe' },
    sqeVerifiedDate: { type: DataTypes.DATEONLY, allowNull: true, field: 'sqe_verified_date' },

    /* D7 fixed */
    documentsUpdated: { type: DataTypes.ARRAY(DataTypes.TEXT), allowNull: true, field: 'documents_updated' },

    /* D8 fixed */
    allSectionsCompleted: { type: DataTypes.BOOLEAN, allowNull: true, defaultValue: false, field: 'all_sections_completed' },
    approvedBy: { type: DataTypes.STRING(500), allowNull: true, field: 'approved_by' },
    dateOfClosure: { type: DataTypes.DATEONLY, allowNull: true, field: 'date_of_closure' },

    /* status */
    status: { type: DataTypes.ENUM('draft', 'in_progress', 'pending_verification', 'closed'), allowNull: false, defaultValue: 'draft', field: 'status' },
  },
  { sequelize, tableName: 'eight_d_reports', paranoid: true, indexes: [{ name: 'eight_d_reports_plant_report_no', unique: true, fields: ['plant_id', 'report_no'] }] }
)

encryptFields(EightDReport, [
  'productName', 'customerName', 'defectDescription',
  'problemWhere', 'occurrenceRootCause', 'escapeRootCause',
])

module.exports = EightDReport
