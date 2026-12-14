const { sequelize, Role, Permission, RolePermission, UserPermission } = require('../models')
const { Op } = require('sequelize')
const { getRedisClient } = require('@aerospace/shared-utils')
const { invalidatePermissionTree } = require('./permission-tree')
const { invalidateRolePermsCache } = require('../services/role.service')

async function invalidateModulesCache() {
  try {
    const redis = getRedisClient()
    let cursor = '0'
    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', 'cache:auth:permissions:modules*', 'COUNT', 200)
      cursor = nextCursor
      if (keys.length > 0) await redis.del(...keys)
    } while (cursor !== '0')
  } catch (err) {
    console.error('modules cache flush error:', err.message)
  }
}

const ACTION_WORDS = { VIEW: 'View', CREATE: 'Add', EDIT: 'Edit', DELETE: 'Delete', REVIEW: 'Review', APPROVE: 'Approve' }

// Permission hierarchy: headline section → feature → action slugs.
// Headline labels match the sidebar section names (useFeatureNames.tsx),
// feature labels match the sidebar item labels (Sidebar.tsx).
const HEADLINES = [
  {
    slug: 'SECTION_SALES',
    label: 'Sales / Marketing',
    features: [
      { label: 'Customer Detail', slugs: ['SALES_CUSTOMER_VIEW', 'SALES_CUSTOMER_CREATE', 'SALES_CUSTOMER_EDIT', 'SALES_CUSTOMER_DELETE'] },
      { label: 'Quotation', slugs: ['SALES_QUOTATION_VIEW', 'SALES_QUOTATION_CREATE', 'SALES_QUOTATION_EDIT', 'SALES_QUOTATION_DELETE'] },
      { label: 'Customer Order', slugs: ['SALES_CUSTOMER_ORDER_VIEW', 'SALES_CUSTOMER_ORDER_CREATE', 'SALES_CUSTOMER_ORDER_EDIT', 'SALES_CUSTOMER_ORDER_DELETE'] },
      { label: 'Work Order / Sale Order', slugs: ['SALES_WORK_ORDER_VIEW', 'SALES_WORK_ORDER_CREATE', 'SALES_WORK_ORDER_EDIT', 'SALES_WORK_ORDER_DELETE'] },
      { label: 'Sale Invoice', slugs: ['SALES_SALE_INVOICE_VIEW', 'SALES_SALE_INVOICE_CREATE', 'SALES_SALE_INVOICE_EDIT', 'SALES_SALE_INVOICE_DELETE'] },
    ],
  },
  {
    slug: 'SECTION_DESIGN',
    label: 'Design & Development',
    features: [
      { label: 'Design Input Report', slugs: ['DESIGN_INPUT_REPORT_VIEW', 'DESIGN_INPUT_REPORT_CREATE', 'DESIGN_INPUT_REPORT_EDIT', 'DESIGN_INPUT_REPORT_DELETE', 'DESIGN_INPUT_REPORT_REVIEW', 'DESIGN_INPUT_REPORT_APPROVE'] },
      { label: 'Design Development Plan Review', slugs: ['DESIGN_PLAN_REVIEW_VIEW', 'DESIGN_PLAN_REVIEW_CREATE', 'DESIGN_PLAN_REVIEW_EDIT', 'DESIGN_PLAN_REVIEW_DELETE', 'DESIGN_PLAN_REVIEW_REVIEW', 'DESIGN_PLAN_REVIEW_APPROVE'] },
      { label: 'Design Development Output Document List', slugs: ['DESIGN_OUTPUT_DOCUMENT_VIEW', 'DESIGN_OUTPUT_DOCUMENT_CREATE', 'DESIGN_OUTPUT_DOCUMENT_EDIT', 'DESIGN_OUTPUT_DOCUMENT_DELETE', 'DESIGN_OUTPUT_DOCUMENT_REVIEW', 'DESIGN_OUTPUT_DOCUMENT_APPROVE'] },
    ],
  },
  {
    slug: 'SECTION_ENGINEERING',
    label: 'Engineering / Planning',
    features: [
      { label: 'Projects', slugs: ['ENGINEERING_PROJECT_VIEW', 'ENGINEERING_PROJECT_CREATE', 'ENGINEERING_PROJECT_EDIT', 'ENGINEERING_PROJECT_DELETE'] },
      { label: 'Product Detail', slugs: ['ENGINEERING_PRODUCT_VIEW', 'ENGINEERING_PRODUCT_CREATE', 'ENGINEERING_PRODUCT_EDIT', 'ENGINEERING_PRODUCT_DELETE'] },
      { label: 'Sub Assy', slugs: ['ENGINEERING_SUB_ASSY_VIEW', 'ENGINEERING_SUB_ASSY_CREATE', 'ENGINEERING_SUB_ASSY_EDIT', 'ENGINEERING_SUB_ASSY_DELETE'] },
      { label: 'Process Detail', slugs: ['ENGINEERING_PROCESS_DETAIL_VIEW', 'ENGINEERING_PROCESS_DETAIL_CREATE', 'ENGINEERING_PROCESS_DETAIL_EDIT', 'ENGINEERING_PROCESS_DETAIL_DELETE'] },
      { label: 'Raw Material Details', slugs: ['ENGINEERING_PART_VIEW', 'ENGINEERING_PART_CREATE', 'ENGINEERING_PART_EDIT', 'ENGINEERING_PART_DELETE'] },
      { label: 'BOM', slugs: ['ENGINEERING_BOM_VIEW', 'ENGINEERING_BOM_CREATE', 'ENGINEERING_BOM_EDIT', 'ENGINEERING_BOM_DELETE'] },
      { label: 'Engineering Change Note', slugs: ['ENGINEERING_ECN_VIEW', 'ENGINEERING_ECN_CREATE', 'ENGINEERING_ECN_EDIT', 'ENGINEERING_ECN_DELETE', 'ECN_APPROVE'] },
      { label: 'Process & Machine Mapping', slugs: ['ENGINEERING_PROCESS_MACHINE_MAPPING_VIEW', 'ENGINEERING_PROCESS_MACHINE_MAPPING_CREATE', 'ENGINEERING_PROCESS_MACHINE_MAPPING_EDIT', 'ENGINEERING_PROCESS_MACHINE_MAPPING_DELETE'] },
    ],
  },
  {
    slug: 'SECTION_MATERIALS',
    label: 'Material Management',
    features: [
      { label: 'Supplier Detail', slugs: ['VENDORS_VIEW', 'VENDORS_CREATE', 'VENDORS_EDIT', 'VENDORS_DELETE'] },
      { label: 'Purchase Order', slugs: ['PURCHASE_ORDERS_VIEW', 'PURCHASE_ORDERS_CREATE', 'PURCHASE_ORDERS_EDIT', 'PURCHASE_ORDERS_DELETE', 'MATERIAL_PO_MANAGE', 'MATERIAL_PO_APPROVE'] },
      { label: 'Stock Register', slugs: ['MATERIAL_STOCK_REGISTER_VIEW', 'MATERIAL_STOCK_REGISTER_CREATE', 'MATERIAL_STOCK_REGISTER_EDIT', 'MATERIAL_STOCK_REGISTER_DELETE'] },
      { label: 'Material Inward', slugs: ['MATERIAL_INWARD_VIEW', 'MATERIAL_INWARD_CREATE', 'MATERIAL_INWARD_EDIT', 'MATERIAL_INWARD_DELETE'] },
      { label: 'Material Issue', slugs: ['MATERIAL_ISSUES_VIEW', 'MATERIAL_ISSUES_CREATE', 'MATERIAL_ISSUES_EDIT', 'MATERIAL_ISSUES_DELETE'] },
      { label: 'Material Returned', slugs: ['MATERIAL_RETURNS_VIEW', 'MATERIAL_RETURNS_CREATE', 'MATERIAL_RETURNS_EDIT', 'MATERIAL_RETURNS_DELETE'] },
      { label: 'Rejection Return', slugs: ['REJECTION_RETURNS_VIEW', 'REJECTION_RETURNS_CREATE', 'REJECTION_RETURNS_EDIT', 'REJECTION_RETURNS_DELETE'] },
      { label: 'Purchase Inward', slugs: ['PURCHASE_INWARD_VIEW', 'PURCHASE_INWARD_CREATE', 'PURCHASE_INWARD_EDIT', 'PURCHASE_INWARD_DELETE'] },
      { label: 'Outsourcing', slugs: ['OUTSOURCING_ORDERS_VIEW', 'OUTSOURCING_ORDERS_CREATE', 'OUTSOURCING_ORDERS_EDIT', 'OUTSOURCING_ORDERS_DELETE'] },
      { label: 'Outsourcing Inward', slugs: ['OUTSOURCING_INWARD_VIEW', 'OUTSOURCING_INWARD_CREATE', 'OUTSOURCING_INWARD_EDIT', 'OUTSOURCING_INWARD_DELETE'] },
      { label: 'RM Picklist Outsourcing', slugs: ['OUTSOURCING_RM_PICKLIST_VIEW'] },
      { label: 'Vendor Stock', slugs: ['VENDOR_STOCK_VIEW'] },
      { label: 'Order Register', slugs: ['ORDER_REGISTER_VIEW', 'ORDER_REGISTER_CREATE', 'ORDER_REGISTER_EDIT', 'ORDER_REGISTER_DELETE', 'MATERIAL_ORDER_REGISTER_MANAGE'] },
      { label: 'Delivery Challans', slugs: ['DELIVERY_CHALLANS_VIEW', 'DELIVERY_CHALLANS_CREATE', 'DELIVERY_CHALLANS_EDIT', 'DELIVERY_CHALLANS_DELETE'] },
      { label: 'Inventory Allocation', slugs: ['INVENTORY_ALLOCATION_VIEW', 'INVENTORY_ALLOCATION_CREATE', 'INVENTORY_ALLOCATION_EDIT', 'INVENTORY_ALLOCATION_DELETE'] },
      { label: 'Quarantine Review', slugs: ['QUARANTINE_REVIEW_VIEW', 'QUARANTINE_REVIEW_EDIT'] },
      { label: 'Batch Traceability', slugs: ['BATCH_TRACEABILITY_VIEW'] },
      { label: 'Material Batches', slugs: ['BATCH_MANAGEMENT_VIEW', 'BATCH_MANAGEMENT_CREATE', 'BATCH_MANAGEMENT_EDIT', 'BATCH_MANAGEMENT_DELETE'] },
      { label: 'Misc', slugs: ['MATERIAL_CHALLAN_VIEW', 'MATERIAL_DISPATCH_VIEW', 'MATERIAL_INVENTORY_VIEW'] },
    ],
  },
  {
    slug: 'SECTION_PRODUCTION',
    label: 'Production',
    features: [
      { label: 'Batches', slugs: ['BATCHMANAGEMENT_VIEW', 'BATCHMANAGEMENT_CREATE', 'BATCHMANAGEMENT_EDIT', 'BATCHMANAGEMENT_DELETE'] },
      { label: 'Route Card', slugs: ['PRODUCTION_ROUTE_CARD_VIEW', 'PRODUCTION_ROUTE_CARD_CREATE', 'PRODUCTION_ROUTE_CARD_EDIT', 'PRODUCTION_ROUTE_CARD_DELETE'] },
      { label: 'Route Card Line', hidden: true, slugs: ['PRODUCTION_ROUTE_CARD_LINE_VIEW', 'PRODUCTION_ROUTE_CARD_LINE_CREATE', 'PRODUCTION_ROUTE_CARD_LINE_EDIT', 'PRODUCTION_ROUTE_CARD_LINE_DELETE'] },
      { label: 'Material Requisition', slugs: ['MATERIAL_REQUIREMENTS_VIEW', 'MATERIAL_REQUIREMENTS_CREATE', 'MATERIAL_REQUIREMENTS_EDIT', 'MATERIAL_REQUIREMENTS_DELETE'] },
      { label: 'Material Returned Note', slugs: ['MATERIAL_RETURNED_NOTES_VIEW', 'MATERIAL_RETURNED_NOTES_CREATE', 'MATERIAL_RETURNED_NOTES_EDIT', 'MATERIAL_RETURNED_NOTES_DELETE'] },
      { label: 'Machine Schedule', slugs: ['PRODUCTION_MACHINE_SCHEDULE_VIEW', 'PRODUCTION_MACHINE_SCHEDULE_CREATE', 'PRODUCTION_MACHINE_SCHEDULE_EDIT', 'PRODUCTION_MACHINE_SCHEDULE_DELETE'] },
      { label: 'Log Entry', slugs: ['PRODUCTION_LOG_ENTRY_VIEW', 'PRODUCTION_LOG_ENTRY_CREATE', 'PRODUCTION_LOG_ENTRY_EDIT', 'PRODUCTION_LOG_ENTRY_DELETE'] },
      { label: 'Fixture Detail', slugs: ['PRODUCTION_FIXTURE_DETAIL_VIEW', 'PRODUCTION_FIXTURE_DETAIL_CREATE', 'PRODUCTION_FIXTURE_DETAIL_EDIT', 'PRODUCTION_FIXTURE_DETAIL_DELETE'] },
      { label: 'Tools', slugs: ['PRODUCTION_TOOL_VIEW', 'PRODUCTION_TOOL_CREATE', 'PRODUCTION_TOOL_EDIT', 'PRODUCTION_TOOL_DELETE'] },
    ],
  },
  {
    slug: 'SECTION_MAINTENANCE',
    label: 'Maintenance',
    features: [
      { label: 'Machine Detail', slugs: ['MAINTENANCE_MACHINE_VIEW', 'MAINTENANCE_MACHINE_CREATE', 'MAINTENANCE_MACHINE_EDIT', 'MAINTENANCE_MACHINE_DELETE'] },
      { label: 'Planned Maintenance', slugs: ['MAINTENANCE_PLANNED_MAINTENANCE_VIEW', 'MAINTENANCE_PLANNED_MAINTENANCE_CREATE', 'MAINTENANCE_PLANNED_MAINTENANCE_EDIT', 'MAINTENANCE_PLANNED_MAINTENANCE_DELETE'] },
      { label: 'Maintenance Detail', slugs: ['MAINTENANCE_DETAIL_VIEW', 'MAINTENANCE_DETAIL_CREATE', 'MAINTENANCE_DETAIL_EDIT', 'MAINTENANCE_DETAIL_DELETE'] },
      { label: 'Spares Management', slugs: ['MAINTENANCE_SPARE_VIEW', 'MAINTENANCE_SPARE_CREATE', 'MAINTENANCE_SPARE_EDIT', 'MAINTENANCE_SPARE_DELETE'] },
    ],
  },
  {
    slug: 'SECTION_QUALITY',
    label: 'Quality',
    features: [
      { label: 'Quality Plan', slugs: ['QUALITY_PLAN_VIEW', 'QUALITY_PLAN_CREATE', 'QUALITY_PLAN_EDIT', 'QUALITY_PLAN_DELETE'] },
      { label: 'Incoming Inspection', slugs: ['QUALITY_INCOMING_INSPECTION_VIEW', 'QUALITY_INCOMING_INSPECTION_CREATE', 'QUALITY_INCOMING_INSPECTION_EDIT', 'QUALITY_INCOMING_INSPECTION_DELETE'] },
      { label: 'In-process Inspection', slugs: ['QUALITY_INPROCESS_INSPECTION_VIEW', 'QUALITY_INPROCESS_INSPECTION_CREATE', 'QUALITY_INPROCESS_INSPECTION_EDIT', 'QUALITY_INPROCESS_INSPECTION_DELETE'] },
      { label: 'Final Inspection', slugs: ['QUALITY_FINAL_INSPECTION_VIEW', 'QUALITY_FINAL_INSPECTION_CREATE', 'QUALITY_FINAL_INSPECTION_EDIT', 'QUALITY_FINAL_INSPECTION_DELETE'] },
      { label: 'FG Credit', slugs: ['QUALITY_FINAL_VIEW', 'QUALITY_FINAL_CREATE'] },
      { label: 'Non-Conformance', slugs: ['QUALITY_NCR_VIEW', 'QUALITY_NCR_CREATE', 'QUALITY_NCR_EDIT', 'QUALITY_NCR_DELETE'] },
      { label: 'Customer Complaint', slugs: ['QUALITY_CUSTOMER_COMPLAINT_VIEW', 'QUALITY_CUSTOMER_COMPLAINT_CREATE', 'QUALITY_CUSTOMER_COMPLAINT_EDIT', 'QUALITY_CUSTOMER_COMPLAINT_DELETE'] },
      { label: 'FAI Report', slugs: ['QUALITY_FAI_REPORT_VIEW', 'QUALITY_FAI_REPORT_CREATE', 'QUALITY_FAI_REPORT_EDIT', 'QUALITY_FAI_REPORT_DELETE'] },
      { label: 'Dimension Report', slugs: ['QUALITY_DIMENSION_REPORT_VIEW', 'QUALITY_DIMENSION_REPORT_CREATE', 'QUALITY_DIMENSION_REPORT_EDIT', 'QUALITY_DIMENSION_REPORT_DELETE'] },
      { label: 'Instrument', slugs: ['QUALITY_INSTRUMENT_VIEW', 'QUALITY_INSTRUMENT_CREATE', 'QUALITY_INSTRUMENT_EDIT', 'QUALITY_INSTRUMENT_DELETE'] },
      { label: 'Calibration Plan', slugs: ['QUALITY_CALIBRATION_PLAN_VIEW', 'QUALITY_CALIBRATION_PLAN_CREATE', 'QUALITY_CALIBRATION_PLAN_EDIT', 'QUALITY_CALIBRATION_PLAN_DELETE'] },
      { label: 'Traceability', slugs: ['QUALITY_TRACEABILITY_VIEW'] },
    ],
  },
  {
    slug: 'SECTION_TRAINING',
    label: 'Training & Competency',
    features: [
      { label: 'Categories', slugs: ['TRAINING_CATEGORY_VIEW', 'TRAINING_CATEGORY_CREATE', 'TRAINING_CATEGORY_EDIT', 'TRAINING_CATEGORY_DELETE'] },
      { label: 'Training Items', slugs: ['TRAINING_ITEM_VIEW', 'TRAINING_ITEM_CREATE', 'TRAINING_ITEM_EDIT', 'TRAINING_ITEM_DELETE'] },
      { label: 'Training Plans', slugs: ['TRAINING_PLAN_VIEW', 'TRAINING_PLAN_CREATE', 'TRAINING_PLAN_EDIT', 'TRAINING_PLAN_DELETE'] },
      { label: 'Assign Training', slugs: ['TRAINING_ASSIGNMENT_VIEW', 'TRAINING_ASSIGNMENT_CREATE', 'TRAINING_ASSIGNMENT_EDIT', 'TRAINING_ASSIGNMENT_DELETE'] },
      { label: 'External Training', slugs: ['TRAINING_EXTERNAL_VIEW', 'TRAINING_EXTERNAL_CREATE', 'TRAINING_EXTERNAL_EDIT', 'TRAINING_EXTERNAL_DELETE'] },
      { label: 'Skill Matrix', slugs: ['TRAINING_SKILL_MATRIX_VIEW', 'TRAINING_SKILL_MATRIX_CREATE', 'TRAINING_SKILL_MATRIX_EDIT', 'TRAINING_SKILL_MATRIX_DELETE'] },
      { label: 'Competency', slugs: ['TRAINING_COMPETENCY_VIEW', 'TRAINING_COMPETENCY_CREATE', 'TRAINING_COMPETENCY_EDIT', 'TRAINING_COMPETENCY_DELETE'] },
    ],
  },
  {
    slug: 'SECTION_ADMIN',
    label: 'Administration',
    features: [
      { label: 'Users', slugs: ['USERS_VIEW', 'USERS_CREATE', 'USERS_EDIT', 'USERS_DELETE'] },
      { label: 'Departments', slugs: ['DEPARTMENTS_VIEW', 'DEPARTMENTS_CREATE', 'DEPARTMENTS_EDIT', 'DEPARTMENTS_DELETE'] },
      { label: 'Roles', slugs: ['ROLES_VIEW', 'ROLES_CREATE', 'ROLES_EDIT', 'ROLES_DELETE'] },
      { label: 'Permissions', slugs: ['PERMISSIONS_VIEW', 'PERMISSIONS_CREATE', 'PERMISSIONS_EDIT', 'PERMISSIONS_DELETE'] },
      { label: 'Login Logs', slugs: ['AUDIT_LOGS_VIEW', 'AUDIT_LOGS_CREATE', 'AUDIT_LOGS_EDIT', 'AUDIT_LOGS_DELETE'] },
      { label: 'System Admin', slugs: ['SYSTEM_ADMIN'] },
      { label: 'RBAC Manage', slugs: ['RBAC_MANAGE'] },
    ],
  },
  {
    slug: 'SECTION_BILLING',
    label: 'Billing',
    features: [
      { label: 'Billing Portal', slugs: ['BILLING_VIEW'] },
    ],
  },
  {
    slug: 'SECTION_SETTINGS',
    label: 'Settings',
    features: [
      { label: 'Company', slugs: ['SETTINGS_COMPANY_MANAGE'] },
      { label: 'Theme Configuration', slugs: ['SETTINGS_THEME_MANAGE'] },
      { label: 'Notifications', slugs: ['SETTINGS_NOTIFICATION_MANAGE'] },
      { label: 'Name Configuration', slugs: ['SETTINGS_NAME_CONFIG_MANAGE'] },
      { label: 'Documented Series', slugs: ['SETTINGS_DOCUMENT_SERIES_VIEW', 'SETTINGS_DOCUMENT_SERIES_MANAGE'] },
      { label: 'Supplier Scope', slugs: ['SETTINGS_SUPPLIER_SCOPE_MANAGE'] },
      { label: 'Customer Segment', slugs: ['SETTINGS_CUSTOMER_SEGMENT_MANAGE'] },
      { label: 'Machine Types', slugs: ['SETTINGS_MACHINE_TYPE_MANAGE'] },
      { label: 'Units', slugs: ['SETTINGS_UNIT_MANAGE'] },
      { label: 'Matrix Skills', slugs: ['SETTINGS_SKILL_MATRIX_FIELD_VIEW', 'SETTINGS_SKILL_MATRIX_FIELD_MANAGE'] },
      { label: 'Backup', slugs: ['SETTINGS_BACKUP_VIEW', 'SETTINGS_BACKUP_MANAGE'] },
    ],
  },
]

const ALL_ACCESS_SLUG = 'ALL_ACCESS'

const PREFIX_TO_HEADLINE = [
  ['SALES_', 'SECTION_SALES'],
  ['DESIGN_', 'SECTION_DESIGN'],
  ['BILLING_', 'SECTION_BILLING'],
  ['ENGINEERING_', 'SECTION_ENGINEERING'],
  ['ECN_', 'SECTION_ENGINEERING'],
  ['VENDORS_', 'SECTION_MATERIALS'],
  ['PURCHASE_', 'SECTION_MATERIALS'],
  ['MATERIAL_', 'SECTION_MATERIALS'],
  ['ORDER_REGISTER', 'SECTION_MATERIALS'],
  ['DELIVERY_', 'SECTION_MATERIALS'],
  ['INVENTORY_', 'SECTION_MATERIALS'],
  ['QUARANTINE_', 'SECTION_MATERIALS'],
  ['BATCH_TRACEABILITY', 'SECTION_MATERIALS'],
  ['BATCH_MANAGEMENT_', 'SECTION_MATERIALS'],
  ['REJECTION_', 'SECTION_MATERIALS'],
  ['OUTSOURCING_', 'SECTION_MATERIALS'],
  ['PRODUCTION_', 'SECTION_PRODUCTION'],
  ['BATCHMANAGEMENT_', 'SECTION_PRODUCTION'],
  ['MAINTENANCE_', 'SECTION_MAINTENANCE'],
  ['QUALITY_', 'SECTION_QUALITY'],
  ['TRAINING_', 'SECTION_TRAINING'],
  ['SETTINGS_', 'SECTION_SETTINGS'],
  ['USERS_', 'SECTION_ADMIN'],
  ['DEPARTMENTS_', 'SECTION_ADMIN'],
  ['ROLES_', 'SECTION_ADMIN'],
  ['PERMISSIONS_', 'SECTION_ADMIN'],
  ['AUDIT_', 'SECTION_ADMIN'],
  ['SYSTEM_', 'SECTION_ADMIN'],
  ['RBAC_', 'SECTION_ADMIN'],
]

function titleCase(word) {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
}

function actionWord(slug) {
  const parts = slug.split('_')
  const last = parts[parts.length - 1]
  if (ACTION_WORDS[last]) return ACTION_WORDS[last]
  return titleCase(last)
}

function baseSlug(slug) {
  return slug.replace(/_(VIEW|CREATE|EDIT|DELETE|MANAGE|APPROVE)$/, '')
}

function friendlyBase(slug) {
  return baseSlug(slug).split('_').map(titleCase).join(' ')
}

function buildName(headline, feature, slug) {
  const word = actionWord(slug)
  const label = feature.toLowerCase().endsWith(word.toLowerCase())
    ? feature
    : `${feature} ${word}`
  return `${headline} / ${label}`.slice(0, 100)
}

const HEADLINE_BY_SLUG = Object.fromEntries(HEADLINES.map((h) => [h.slug, h]))

const ALL_PERMISSIONS = []
for (const headline of HEADLINES) {
  ALL_PERMISSIONS.push({
    slug: headline.slug,
    name: headline.label.slice(0, 100),
    module: headline.label,
    feature: null,
    scope: 'headline',
    parentSlug: null,
    description: `Grants every permission under ${headline.label}`,
  })
  for (const feature of headline.features) {
    for (const slug of feature.slugs) {
      ALL_PERMISSIONS.push({
        slug,
        name: buildName(headline.label, feature.label, slug),
        module: headline.label,
        feature: feature.label,
        scope: feature.hidden ? 'hidden' : 'feature',
        parentSlug: headline.slug,
        description: null,
      })
    }
  }
}

const ROLE_PERMISSIONS = {
  'system-admin': ['ALL_ACCESS'],
  'qa-inspector': [
    'QUALITY_PLAN_VIEW', 'QUALITY_PLAN_CREATE', 'QUALITY_PLAN_EDIT',
    'QUALITY_INCOMING_INSPECTION_VIEW', 'QUALITY_INCOMING_INSPECTION_CREATE', 'QUALITY_INCOMING_INSPECTION_EDIT', 'QUALITY_INCOMING_INSPECTION_DELETE',
    'QUALITY_NCR_VIEW', 'QUALITY_NCR_CREATE',
    'MATERIAL_STOCK_REGISTER_VIEW', 'MATERIAL_INWARD_VIEW',
  ],
  'procurement-officer': [
    'PURCHASE_ORDERS_VIEW', 'PURCHASE_ORDERS_CREATE', 'PURCHASE_ORDERS_EDIT',
    'OUTSOURCING_ORDERS_VIEW', 'OUTSOURCING_ORDERS_CREATE', 'OUTSOURCING_ORDERS_EDIT',
    'OUTSOURCING_INWARD_VIEW', 'OUTSOURCING_INWARD_CREATE',
    'OUTSOURCING_RM_PICKLIST_VIEW',
    'VENDOR_STOCK_VIEW',
    'VENDORS_VIEW', 'VENDORS_CREATE',
    'MATERIAL_STOCK_REGISTER_VIEW', 'MATERIAL_INWARD_VIEW',
  ],
  'shop-floor-supervisor': [
    'BATCHMANAGEMENT_VIEW', 'BATCHMANAGEMENT_CREATE', 'BATCHMANAGEMENT_EDIT',
    'BATCH_MANAGEMENT_VIEW', 'BATCH_MANAGEMENT_CREATE', 'BATCH_MANAGEMENT_EDIT',
    'PRODUCTION_ROUTE_CARD_VIEW', 'PRODUCTION_ROUTE_CARD_CREATE', 'PRODUCTION_ROUTE_CARD_EDIT',
    'PRODUCTION_LOG_ENTRY_VIEW', 'PRODUCTION_LOG_ENTRY_CREATE',
    'MATERIAL_STOCK_REGISTER_VIEW',
  ],
  'program-manager': [
    'SALES_CUSTOMER_VIEW', 'SALES_QUOTATION_VIEW', 'SALES_QUOTATION_CREATE',
    'SALES_CUSTOMER_ORDER_VIEW', 'SALES_WORK_ORDER_VIEW',
    'ENGINEERING_PRODUCT_VIEW', 'ENGINEERING_PROCESS_DETAIL_VIEW',
    'ENGINEERING_PROJECT_VIEW', 'ENGINEERING_PROJECT_CREATE', 'ENGINEERING_PROJECT_EDIT',
    'DESIGN_INPUT_REPORT_VIEW', 'DESIGN_INPUT_REPORT_CREATE', 'DESIGN_INPUT_REPORT_EDIT',
    'DESIGN_PLAN_REVIEW_VIEW', 'DESIGN_PLAN_REVIEW_CREATE', 'DESIGN_PLAN_REVIEW_EDIT',
    'DESIGN_OUTPUT_DOCUMENT_VIEW', 'DESIGN_OUTPUT_DOCUMENT_CREATE', 'DESIGN_OUTPUT_DOCUMENT_EDIT',
  ],
  'chief-engineer': [
    'DESIGN_INPUT_REPORT_VIEW', 'DESIGN_INPUT_REPORT_CREATE', 'DESIGN_INPUT_REPORT_EDIT', 'DESIGN_INPUT_REPORT_DELETE',
    'DESIGN_PLAN_REVIEW_VIEW', 'DESIGN_PLAN_REVIEW_CREATE', 'DESIGN_PLAN_REVIEW_EDIT', 'DESIGN_PLAN_REVIEW_DELETE',
    'DESIGN_OUTPUT_DOCUMENT_VIEW', 'DESIGN_OUTPUT_DOCUMENT_CREATE', 'DESIGN_OUTPUT_DOCUMENT_EDIT', 'DESIGN_OUTPUT_DOCUMENT_DELETE',
  ],
}

function inferHeadlineSlug(slug) {
  for (const [prefix, headlineSlug] of PREFIX_TO_HEADLINE) {
    if (slug.startsWith(prefix)) return headlineSlug
  }
  return null
}

async function upsertPermission(values) {
  const [perm, wasCreated] = await Permission.findOrCreate({
    where: { slug: values.slug },
    defaults: values,
  })
  if (!wasCreated) {
    const patch = {}
    if (perm.name !== values.name) patch.name = values.name
    if (perm.module !== values.module) patch.module = values.module
    if ((perm.feature || null) !== (values.feature || null)) patch.feature = values.feature
    if (perm.scope !== values.scope) patch.scope = values.scope
    const nextParent = values.parentId || null
    if ((perm.parentId || null) !== nextParent) patch.parentId = nextParent
    if (values.description !== undefined && (perm.description || null) !== (values.description || null)) patch.description = values.description
    if (Object.keys(patch).length > 0) {
      await perm.update(patch)
      return { perm, wasCreated, updated: true }
    }
  }
  return { perm, wasCreated, updated: false }
}

async function seedPermissions() {
  invalidatePermissionTree()
  await invalidateRolePermsCache()
  await invalidateModulesCache()

  const permMap = {}
  let created = 0
  let updated = 0

  for (const values of ALL_PERMISSIONS) {
    const { perm, wasCreated, updated: didUpdate } = await upsertPermission({
      slug: values.slug,
      name: values.name,
      module: values.module,
      feature: values.feature,
      scope: values.scope,
      parentId: null,
      description: values.description,
    })
    permMap[values.slug] = perm
    if (wasCreated) created++
    if (didUpdate) updated++
  }

  // Second pass: link feature rows to their headline row.
  for (const values of ALL_PERMISSIONS) {
    if (!values.parentSlug) continue
    const perm = permMap[values.slug]
    const headline = permMap[values.parentSlug]
    if (!perm || !headline) continue
    if ((perm.parentId || null) !== headline.id) {
      await perm.update({ parentId: headline.id })
      updated++
    }
  }

  // ALL_ACCESS keeps module 'All' (used as the super-admin marker) but is still
  // presented as a normal entry in the pickers.
  const [allAccess, allAccessCreated] = await Permission.findOrCreate({
    where: { slug: ALL_ACCESS_SLUG },
    defaults: {
      name: 'All Access',
      slug: ALL_ACCESS_SLUG,
      module: 'All',
      feature: 'All Access',
      scope: 'feature',
      description: 'Unrestricted access to every feature',
    },
  })
  if (allAccessCreated) created++
  else {
    const patch = {}
    if ((allAccess.feature || null) !== 'All Access') patch.feature = 'All Access'
    if (allAccess.scope !== 'feature') patch.scope = 'feature'
    if (allAccess.module !== 'All') patch.module = 'All'
    if (Object.keys(patch).length > 0) {
      await allAccess.update(patch)
      updated++
    }
  }
  permMap[ALL_ACCESS_SLUG] = allAccess

  // Any permission outside the curated tree (legacy seeds, ad-hoc entries)
  // still gets a headline + feature so it stays visible and grouped.
  const orphans = await Permission.findAll({ where: { slug: { [Op.notIn]: Object.keys(permMap) } } })
  for (const perm of orphans) {
    const headlineSlug = inferHeadlineSlug(perm.slug)
    const headline = headlineSlug ? permMap[headlineSlug] : null
    const feature = friendlyBase(perm.slug)
    const patch = {
      feature,
      scope: 'feature',
      parentId: headline ? headline.id : null,
      module: headline ? headline.module : perm.module,
    }
    if (!headline) {
      patch.name = feature.slice(0, 100)
    } else if (perm.name !== buildName(headline.module, feature, perm.slug)) {
      patch.name = buildName(headline.module, feature, perm.slug)
    }
    await perm.update(patch)
    updated++
    permMap[perm.slug] = perm
  }

  let linksCreated = 0
  for (const [roleSlug, slugs] of Object.entries(ROLE_PERMISSIONS)) {
    const role = await Role.findOne({ where: { slug: roleSlug } })
    if (!role) {
      console.log(`  Role '${roleSlug}' not found, skipping`)
      continue
    }
    for (const slug of slugs) {
      const perm = permMap[slug]
      if (!perm) continue
      const [, wasCreated] = await RolePermission.findOrCreate({
        where: { roleId: role.id, permissionId: perm.id },
        defaults: { roleId: role.id, permissionId: perm.id },
      })
      if (wasCreated) linksCreated++
    }
  }

  // Keep Sub Assy access aligned with existing BOM access for every role.
  const BOM_TO_SUB_ASSY = {
    ENGINEERING_BOM_VIEW: 'ENGINEERING_SUB_ASSY_VIEW',
    ENGINEERING_BOM_CREATE: 'ENGINEERING_SUB_ASSY_CREATE',
    ENGINEERING_BOM_EDIT: 'ENGINEERING_SUB_ASSY_EDIT',
    ENGINEERING_BOM_DELETE: 'ENGINEERING_SUB_ASSY_DELETE',
  }
  const bomLinks = await RolePermission.findAll({
    attributes: ['roleId'],
    include: [{
      model: Permission,
      as: 'permission',
      attributes: ['slug'],
      where: { slug: { [Op.in]: Object.keys(BOM_TO_SUB_ASSY) } },
      required: true,
    }],
  })
  for (const link of bomLinks) {
    const subSlug = BOM_TO_SUB_ASSY[link.permission.slug]
    const perm = permMap[subSlug]
    if (!perm) continue
    const [, wasCreated] = await RolePermission.findOrCreate({
      where: { roleId: link.roleId, permissionId: perm.id },
      defaults: { roleId: link.roleId, permissionId: perm.id },
    })
    if (wasCreated) linksCreated++
  }

  // Copy Design Input Report reviewer/approver access into the plan review module.
  const DESIGN_WORKFLOW_COPY = {
    DESIGN_INPUT_REPORT_REVIEW: ['DESIGN_PLAN_REVIEW_VIEW', 'DESIGN_PLAN_REVIEW_REVIEW', 'DESIGN_OUTPUT_DOCUMENT_VIEW', 'DESIGN_OUTPUT_DOCUMENT_REVIEW'],
    DESIGN_INPUT_REPORT_APPROVE: ['DESIGN_PLAN_REVIEW_VIEW', 'DESIGN_PLAN_REVIEW_APPROVE', 'DESIGN_OUTPUT_DOCUMENT_VIEW', 'DESIGN_OUTPUT_DOCUMENT_APPROVE'],
  }
  const inputWorkflowSlugs = Object.keys(DESIGN_WORKFLOW_COPY)
  const roleWorkflowLinks = await RolePermission.findAll({
    attributes: ['roleId'],
    include: [{
      model: Permission,
      as: 'permission',
      attributes: ['slug'],
      where: { slug: { [Op.in]: inputWorkflowSlugs } },
      required: true,
    }],
  })
  for (const link of roleWorkflowLinks) {
    for (const targetSlug of DESIGN_WORKFLOW_COPY[link.permission.slug] || []) {
      const perm = permMap[targetSlug]
      if (!perm) continue
      const [, wasCreated] = await RolePermission.findOrCreate({
        where: { roleId: link.roleId, permissionId: perm.id },
        defaults: { roleId: link.roleId, permissionId: perm.id },
      })
      if (wasCreated) linksCreated++
    }
  }

  const userWorkflowLinks = await UserPermission.findAll({
    attributes: ['userId'],
    include: [{
      model: Permission,
      as: 'permission',
      attributes: ['slug'],
      where: { slug: { [Op.in]: inputWorkflowSlugs } },
      required: true,
    }],
  })
  for (const link of userWorkflowLinks) {
    for (const targetSlug of DESIGN_WORKFLOW_COPY[link.permission.slug] || []) {
      const perm = permMap[targetSlug]
      if (!perm) continue
      await UserPermission.findOrCreate({
        where: { userId: link.userId, permissionId: perm.id },
        defaults: { userId: link.userId, permissionId: perm.id },
      })
    }
  }

  invalidatePermissionTree()
  await invalidateRolePermsCache()
  await invalidateModulesCache()

  const total = await Permission.count()
  console.log('Permissions seeding completed!')
  console.log(`  Permissions created: ${created} new, ${updated} realigned (${total} total)`)
  console.log(`  Role-permission links created: ${linksCreated}`)
}

if (require.main === module) {
  seedPermissions()
    .then(() => process.exit(0))
    .catch((err) => { console.error('Permission seed failed:', err); process.exit(1) })
}

module.exports = { seedPermissions, HEADLINES, ALL_PERMISSIONS }
