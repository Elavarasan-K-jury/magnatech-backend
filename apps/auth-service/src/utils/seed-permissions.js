const { sequelize, Role, Permission, RolePermission } = require('../models')

// Complete CRUD permissions for all sidebar modules
// Each module gets: {MODULE}_VIEW, {MODULE}_CREATE, {MODULE}_EDIT, {MODULE}_DELETE
const MODULE_PERMISSIONS = [
  // Sales
  { module: 'Sales / Customers', slugs: ['SALES_CUSTOMER_VIEW', 'SALES_CUSTOMER_CREATE', 'SALES_CUSTOMER_EDIT', 'SALES_CUSTOMER_DELETE'] },
  { module: 'Sales / Quotations', slugs: ['SALES_QUOTATION_VIEW', 'SALES_QUOTATION_CREATE', 'SALES_QUOTATION_EDIT', 'SALES_QUOTATION_DELETE'] },
  { module: 'Sales / Customer Orders', slugs: ['SALES_CUSTOMER_ORDER_VIEW', 'SALES_CUSTOMER_ORDER_CREATE', 'SALES_CUSTOMER_ORDER_EDIT', 'SALES_CUSTOMER_ORDER_DELETE'] },
  { module: 'Sales / Work Orders', slugs: ['SALES_WORK_ORDER_VIEW', 'SALES_WORK_ORDER_CREATE', 'SALES_WORK_ORDER_EDIT', 'SALES_WORK_ORDER_DELETE'] },
  { module: 'Sales / Sale Invoices', slugs: ['SALES_SALE_INVOICE_VIEW', 'SALES_SALE_INVOICE_CREATE', 'SALES_SALE_INVOICE_EDIT', 'SALES_SALE_INVOICE_DELETE'] },

  // Engineering
  { module: 'Engineering / Products', slugs: ['ENG_PRODUCT_VIEW', 'ENG_PRODUCT_CREATE', 'ENG_PRODUCT_EDIT', 'ENG_PRODUCT_DELETE'] },
  { module: 'Engineering / Processes', slugs: ['ENG_PROCESS_VIEW', 'ENG_PROCESS_CREATE', 'ENG_PROCESS_EDIT', 'ENG_PROCESS_DELETE'] },
  { module: 'Engineering / Raw Materials', slugs: ['ENG_PART_VIEW', 'ENG_PART_CREATE', 'ENG_PART_EDIT', 'ENG_PART_DELETE'] },
  { module: 'Engineering / BOM', slugs: ['ENG_BOM_VIEW', 'ENG_BOM_CREATE', 'ENG_BOM_EDIT', 'ENG_BOM_DELETE'] },
  { module: 'Engineering / ECN', slugs: ['ENG_ECN_VIEW', 'ENG_ECN_CREATE', 'ENG_ECN_EDIT', 'ENG_ECN_DELETE'] },
  { module: 'Engineering / Process Machine Mapping', slugs: ['ENG_MACHINE_MAP_VIEW', 'ENG_MACHINE_MAP_CREATE', 'ENG_MACHINE_MAP_EDIT', 'ENG_MACHINE_MAP_DELETE'] },

  // Materials
  { module: 'Materials / Vendors', slugs: ['MATERIAL_SUPPLIER_VIEW', 'MATERIAL_SUPPLIER_CREATE', 'MATERIAL_SUPPLIER_EDIT', 'MATERIAL_SUPPLIER_DELETE'] },
  { module: 'Materials / Purchase Orders', slugs: ['MATERIAL_PO_VIEW', 'MATERIAL_PO_CREATE', 'MATERIAL_PO_EDIT', 'MATERIAL_PO_DELETE'] },
  { module: 'Materials / Material Inward', slugs: ['MATERIAL_INWARD_VIEW', 'MATERIAL_INWARD_CREATE', 'MATERIAL_INWARD_EDIT', 'MATERIAL_INWARD_DELETE'] },
  { module: 'Materials / Stock Register', slugs: ['MATERIAL_STOCK_VIEW', 'MATERIAL_STOCK_CREATE', 'MATERIAL_STOCK_EDIT', 'MATERIAL_STOCK_DELETE'] },
  { module: 'Materials / Material Issue', slugs: ['MATERIAL_ISSUE_VIEW', 'MATERIAL_ISSUE_CREATE', 'MATERIAL_ISSUE_EDIT', 'MATERIAL_ISSUE_DELETE'] },
  { module: 'Materials / Material Returns', slugs: ['MATERIAL_RETURNS_VIEW', 'MATERIAL_RETURNS_CREATE', 'MATERIAL_RETURNS_EDIT', 'MATERIAL_RETURNS_DELETE'] },
  { module: 'Materials / Rejection Returns', slugs: ['MATERIAL_REJECTION_VIEW', 'MATERIAL_REJECTION_CREATE', 'MATERIAL_REJECTION_EDIT', 'MATERIAL_REJECTION_DELETE'] },
  { module: 'Materials / Material Requisition', slugs: ['MATERIAL_REQUIREMENTS_VIEW', 'MATERIAL_REQUIREMENTS_CREATE', 'MATERIAL_REQUIREMENTS_EDIT', 'MATERIAL_REQUIREMENTS_DELETE'] },
  { module: 'Materials / Material Returned Notes', slugs: ['MATERIAL_RETURNED_NOTES_VIEW', 'MATERIAL_RETURNED_NOTES_CREATE', 'MATERIAL_RETURNED_NOTES_EDIT', 'MATERIAL_RETURNED_NOTES_DELETE'] },

  // Production
  { module: 'Production / Batches', slugs: ['BATCHMANAGEMENT_VIEW', 'BATCHMANAGEMENT_CREATE', 'BATCHMANAGEMENT_EDIT', 'BATCHMANAGEMENT_DELETE'] },
  { module: 'Production / Route Card', slugs: ['PROD_ROUTE_CARD_VIEW', 'PROD_ROUTE_CARD_CREATE', 'PROD_ROUTE_CARD_EDIT', 'PROD_ROUTE_CARD_DELETE'] },
  { module: 'Production / Log Entry', slugs: ['PROD_LOG_ENTRY_VIEW', 'PROD_LOG_ENTRY_CREATE', 'PROD_LOG_ENTRY_EDIT', 'PROD_LOG_ENTRY_DELETE'] },
  { module: 'Production / Machine Schedule', slugs: ['PROD_MACHINE_SCHEDULE_VIEW', 'PROD_MACHINE_SCHEDULE_CREATE', 'PROD_MACHINE_SCHEDULE_EDIT', 'PROD_MACHINE_SCHEDULE_DELETE'] },
  { module: 'Production / Fixture Detail', slugs: ['PROD_FIXTURE_VIEW', 'PROD_FIXTURE_CREATE', 'PROD_FIXTURE_EDIT', 'PROD_FIXTURE_DELETE'] },
  { module: 'Production / Tools', slugs: ['PROD_TOOL_VIEW', 'PROD_TOOL_CREATE', 'PROD_TOOL_EDIT', 'PROD_TOOL_DELETE'] },

  // Maintenance
  { module: 'Maintenance / Machine Detail', slugs: ['MAINT_MACHINE_VIEW', 'MAINT_MACHINE_CREATE', 'MAINT_MACHINE_EDIT', 'MAINT_MACHINE_DELETE'] },
  { module: 'Maintenance / Planned Maintenance', slugs: ['MAINT_PLANNED_VIEW', 'MAINT_PLANNED_CREATE', 'MAINT_PLANNED_EDIT', 'MAINT_PLANNED_DELETE'] },
  { module: 'Maintenance / Maintenance Detail', slugs: ['MAINT_DETAIL_VIEW', 'MAINT_DETAIL_CREATE', 'MAINT_DETAIL_EDIT', 'MAINT_DETAIL_DELETE'] },
  { module: 'Maintenance / Spares Management', slugs: ['MAINT_SPARES_VIEW', 'MAINT_SPARES_CREATE', 'MAINT_SPARES_EDIT', 'MAINT_SPARES_DELETE'] },

  // Quality
  { module: 'Quality / Quality Plan', slugs: ['QUALITY_PLAN_VIEW', 'QUALITY_PLAN_CREATE', 'QUALITY_PLAN_EDIT', 'QUALITY_PLAN_DELETE'] },
  { module: 'Quality / Incoming Inspection', slugs: ['QUALITY_INCOMING_VIEW', 'QUALITY_INCOMING_CREATE', 'QUALITY_INCOMING_EDIT', 'QUALITY_INCOMING_DELETE'] },
  { module: 'Quality / In-process Inspection', slugs: ['QUALITY_INPROCESS_VIEW', 'QUALITY_INPROCESS_CREATE', 'QUALITY_INPROCESS_EDIT', 'QUALITY_INPROCESS_DELETE'] },
  { module: 'Quality / Final Inspection', slugs: ['QUALITY_FINAL_VIEW', 'QUALITY_FINAL_CREATE', 'QUALITY_FINAL_EDIT', 'QUALITY_FINAL_DELETE'] },
  { module: 'Quality / Non-Conformance', slugs: ['QUALITY_NCR_VIEW', 'QUALITY_NCR_CREATE', 'QUALITY_NCR_EDIT', 'QUALITY_NCR_DELETE'] },
  { module: 'Quality / Customer Complaint', slugs: ['QUALITY_CUSTOMER_COMPLAINT_VIEW', 'QUALITY_CUSTOMER_COMPLAINT_CREATE', 'QUALITY_CUSTOMER_COMPLAINT_EDIT', 'QUALITY_CUSTOMER_COMPLAINT_DELETE'] },
  { module: 'Quality / FAI Report', slugs: ['QUALITY_FAI_VIEW', 'QUALITY_FAI_CREATE', 'QUALITY_FAI_EDIT', 'QUALITY_FAI_DELETE'] },
  { module: 'Quality / Dimension Report', slugs: ['QUALITY_DIMENSION_VIEW', 'QUALITY_DIMENSION_CREATE', 'QUALITY_DIMENSION_EDIT', 'QUALITY_DIMENSION_DELETE'] },
  { module: 'Quality / Instrument', slugs: ['QUALITY_INSTRUMENT_VIEW', 'QUALITY_INSTRUMENT_CREATE', 'QUALITY_INSTRUMENT_EDIT', 'QUALITY_INSTRUMENT_DELETE'] },
  { module: 'Quality / Calibration Plan', slugs: ['QUALITY_CALIBRATION_VIEW', 'QUALITY_CALIBRATION_CREATE', 'QUALITY_CALIBRATION_EDIT', 'QUALITY_CALIBRATION_DELETE'] },
  { module: 'Quality / Traceability', slugs: ['QUALITY_TRACEABILITY_VIEW'] },

  // Training
  { module: 'Training / Categories', slugs: ['TRAINING_CATEGORY_VIEW', 'TRAINING_CATEGORY_CREATE', 'TRAINING_CATEGORY_EDIT', 'TRAINING_CATEGORY_DELETE'] },
  { module: 'Training / Items', slugs: ['TRAINING_ITEM_VIEW', 'TRAINING_ITEM_CREATE', 'TRAINING_ITEM_EDIT', 'TRAINING_ITEM_DELETE'] },
  { module: 'Training / Plans', slugs: ['TRAINING_PLAN_VIEW', 'TRAINING_PLAN_CREATE', 'TRAINING_PLAN_EDIT', 'TRAINING_PLAN_DELETE'] },
  { module: 'Training / Assignments', slugs: ['TRAINING_ASSIGNMENT_VIEW', 'TRAINING_ASSIGNMENT_CREATE', 'TRAINING_ASSIGNMENT_EDIT', 'TRAINING_ASSIGNMENT_DELETE'] },
  { module: 'Training / External Training', slugs: ['TRAINING_EXTERNAL_VIEW', 'TRAINING_EXTERNAL_CREATE', 'TRAINING_EXTERNAL_EDIT', 'TRAINING_EXTERNAL_DELETE'] },

  // Administration
  { module: 'Administration / Users', slugs: ['USERS_VIEW', 'USERS_CREATE', 'USERS_EDIT', 'USERS_DELETE'] },
  { module: 'Administration / Departments', slugs: ['DEPARTMENTS_VIEW', 'DEPARTMENTS_CREATE', 'DEPARTMENTS_EDIT', 'DEPARTMENTS_DELETE'] },
  { module: 'Administration / Roles', slugs: ['ROLES_VIEW', 'ROLES_CREATE', 'ROLES_EDIT', 'ROLES_DELETE'] },
  { module: 'Administration / Permissions', slugs: ['PERMISSIONS_VIEW', 'PERMISSIONS_CREATE', 'PERMISSIONS_EDIT', 'PERMISSIONS_DELETE'] },
  { module: 'Administration / Audit Logs', slugs: ['AUDIT_LOGS_VIEW', 'AUDIT_LOGS_CREATE', 'AUDIT_LOGS_EDIT', 'AUDIT_LOGS_DELETE'] },
]

// Build flat list from module groups
const ALL_PERMISSIONS = MODULE_PERMISSIONS.flatMap(({ module, slugs }) =>
  slugs.map(slug => {
    const action = slug.split('_').pop()
    const name = module + ' ' + action.charAt(0) + action.slice(1).toLowerCase()
    return { name, slug, module }
  })
)

// Default role → permission mappings
const ROLE_PERMISSIONS = {
  'system-admin': ['ALL_ACCESS'],
  'qa-inspector': [
    'QUALITY_PLAN_VIEW', 'QUALITY_PLAN_CREATE', 'QUALITY_PLAN_EDIT',
    'QUALITY_INCOMING_VIEW', 'QUALITY_INCOMING_CREATE', 'QUALITY_INCOMING_EDIT', 'QUALITY_INCOMING_DELETE',
    'QUALITY_NCR_VIEW', 'QUALITY_NCR_CREATE',
    'MATERIAL_STOCK_VIEW', 'MATERIAL_INWARD_VIEW',
  ],
  'procurement-officer': [
    'MATERIAL_PO_VIEW', 'MATERIAL_PO_CREATE', 'MATERIAL_PO_EDIT',
    'MATERIAL_SUPPLIER_VIEW', 'MATERIAL_SUPPLIER_CREATE',
    'MATERIAL_STOCK_VIEW', 'MATERIAL_INWARD_VIEW',
  ],
  'shop-floor-supervisor': [
    'BATCHMANAGEMENT_VIEW', 'BATCHMANAGEMENT_CREATE', 'BATCHMANAGEMENT_EDIT',
    'PROD_ROUTE_CARD_VIEW', 'PROD_ROUTE_CARD_CREATE', 'PROD_ROUTE_CARD_EDIT',
    'PROD_LOG_ENTRY_VIEW', 'PROD_LOG_ENTRY_CREATE',
    'MATERIAL_STOCK_VIEW',
  ],
  'program-manager': [
    'SALES_CUSTOMER_VIEW', 'SALES_QUOTATION_VIEW', 'SALES_QUOTATION_CREATE',
    'SALES_CUSTOMER_ORDER_VIEW', 'SALES_WORK_ORDER_VIEW',
    'ENG_PRODUCT_VIEW', 'ENG_PROCESS_VIEW',
  ],
}

async function seedPermissions() {
  const permMap = {}
  let created = 0

  for (const p of ALL_PERMISSIONS) {
    const [perm, wasCreated] = await Permission.findOrCreate({
      where: { slug: p.slug },
      defaults: p,
    })
    permMap[p.slug] = perm
    if (wasCreated) created++
  }

  let linksCreated = 0
  for (const [roleSlug, slugs] of Object.entries(ROLE_PERMISSIONS)) {
    const role = await Role.findOne({ where: { slug: roleSlug } })
    if (!role) {
      console.log(`  Role '${roleSlug}' not found, skipping`)
      continue
    }
    for (const slug of slugs) {
      if (slug === 'ALL_ACCESS') continue
      const perm = permMap[slug]
      if (!perm) continue
      const [, wasCreated] = await RolePermission.findOrCreate({
        where: { roleId: role.id, permissionId: perm.id },
        defaults: { roleId: role.id, permissionId: perm.id },
      })
      if (wasCreated) linksCreated++
    }
  }

  console.log('Permissions seeding completed!')
  console.log(`  Permissions created: ${created} new (of ${ALL_PERMISSIONS.length} total)`)
  console.log(`  Role-permission links created: ${linksCreated}`)
}

if (require.main === module) {
  seedPermissions()
    .then(() => process.exit(0))
    .catch((err) => { console.error('Permission seed failed:', err); process.exit(1) })
}

module.exports = { seedPermissions }
