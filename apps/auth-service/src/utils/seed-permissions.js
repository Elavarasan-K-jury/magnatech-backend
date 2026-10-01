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
  { module: 'Engineering / Products', slugs: ['ENGINEERING_PRODUCT_VIEW', 'ENGINEERING_PRODUCT_CREATE', 'ENGINEERING_PRODUCT_EDIT', 'ENGINEERING_PRODUCT_DELETE'] },
  { module: 'Engineering / Process Detail', slugs: ['ENGINEERING_PROCESS_DETAIL_VIEW', 'ENGINEERING_PROCESS_DETAIL_CREATE', 'ENGINEERING_PROCESS_DETAIL_EDIT', 'ENGINEERING_PROCESS_DETAIL_DELETE'] },
  { module: 'Engineering / Raw Materials', slugs: ['ENGINEERING_PART_VIEW', 'ENGINEERING_PART_CREATE', 'ENGINEERING_PART_EDIT', 'ENGINEERING_PART_DELETE'] },
  { module: 'Engineering / BOM', slugs: ['ENGINEERING_BOM_VIEW', 'ENGINEERING_BOM_CREATE', 'ENGINEERING_BOM_EDIT', 'ENGINEERING_BOM_DELETE'] },
  { module: 'Engineering / ECN', slugs: ['ENGINEERING_ECN_VIEW', 'ENGINEERING_ECN_CREATE', 'ENGINEERING_ECN_EDIT', 'ENGINEERING_ECN_DELETE', 'ECN_APPROVE'] },
  { module: 'Engineering / Process Machine Mapping', slugs: ['ENGINEERING_PROCESS_MACHINE_MAPPING_VIEW', 'ENGINEERING_PROCESS_MACHINE_MAPPING_CREATE', 'ENGINEERING_PROCESS_MACHINE_MAPPING_EDIT', 'ENGINEERING_PROCESS_MACHINE_MAPPING_DELETE'] },

  // Materials
  { module: 'Materials / Vendors', slugs: ['VENDORS_VIEW', 'VENDORS_CREATE', 'VENDORS_EDIT', 'VENDORS_DELETE'] },
  { module: 'Materials / Purchase Orders', slugs: ['PURCHASE_ORDERS_VIEW', 'PURCHASE_ORDERS_CREATE', 'PURCHASE_ORDERS_EDIT', 'PURCHASE_ORDERS_DELETE', 'MATERIAL_PO_MANAGE', 'MATERIAL_PO_APPROVE'] },
  { module: 'Materials / Purchase Inward', slugs: ['PURCHASE_INWARD_VIEW', 'PURCHASE_INWARD_CREATE', 'PURCHASE_INWARD_EDIT', 'PURCHASE_INWARD_DELETE'] },
  { module: 'Materials / Material Inward', slugs: ['MATERIAL_INWARD_VIEW', 'MATERIAL_INWARD_CREATE', 'MATERIAL_INWARD_EDIT', 'MATERIAL_INWARD_DELETE'] },
  { module: 'Materials / Stock Register', slugs: ['MATERIAL_STOCK_REGISTER_VIEW', 'MATERIAL_STOCK_REGISTER_CREATE', 'MATERIAL_STOCK_REGISTER_EDIT', 'MATERIAL_STOCK_REGISTER_DELETE'] },
  { module: 'Materials / Material Issue', slugs: ['MATERIAL_ISSUES_VIEW', 'MATERIAL_ISSUES_CREATE', 'MATERIAL_ISSUES_EDIT', 'MATERIAL_ISSUES_DELETE'] },
  { module: 'Materials / Material Returns', slugs: ['MATERIAL_RETURNS_VIEW', 'MATERIAL_RETURNS_CREATE', 'MATERIAL_RETURNS_EDIT', 'MATERIAL_RETURNS_DELETE'] },
  { module: 'Materials / Material Returned Notes', slugs: ['MATERIAL_RETURNED_NOTES_VIEW', 'MATERIAL_RETURNED_NOTES_CREATE', 'MATERIAL_RETURNED_NOTES_EDIT', 'MATERIAL_RETURNED_NOTES_DELETE'] },
  { module: 'Materials / Rejection Returns', slugs: ['REJECTION_RETURNS_VIEW', 'REJECTION_RETURNS_CREATE', 'REJECTION_RETURNS_EDIT', 'REJECTION_RETURNS_DELETE'] },
  { module: 'Materials / Material Requisition', slugs: ['MATERIAL_REQUIREMENTS_CREATE'] },
  { module: 'Materials / Order Register', slugs: ['ORDER_REGISTER_VIEW', 'ORDER_REGISTER_CREATE', 'ORDER_REGISTER_EDIT', 'ORDER_REGISTER_DELETE', 'MATERIAL_ORDER_REGISTER_MANAGE'] },
  { module: 'Materials / Delivery Challans', slugs: ['DELIVERY_CHALLANS_VIEW', 'DELIVERY_CHALLANS_CREATE', 'DELIVERY_CHALLANS_EDIT', 'DELIVERY_CHALLANS_DELETE'] },
  { module: 'Materials / Inventory Allocation', slugs: ['INVENTORY_ALLOCATION_VIEW', 'INVENTORY_ALLOCATION_CREATE', 'INVENTORY_ALLOCATION_EDIT', 'INVENTORY_ALLOCATION_DELETE'] },
  { module: 'Materials / Quarantine Review', slugs: ['QUARANTINE_REVIEW_VIEW', 'QUARANTINE_REVIEW_EDIT'] },
  { module: 'Materials / Batch Traceability', slugs: ['BATCH_TRACEABILITY_VIEW'] },
  { module: 'Materials / Misc', slugs: ['MATERIAL_CHALLAN_VIEW', 'MATERIAL_DISPATCH_VIEW', 'MATERIAL_INVENTORY_VIEW'] },

  // Production
  { module: 'Production / Batches', slugs: ['BATCHMANAGEMENT_VIEW', 'BATCHMANAGEMENT_CREATE', 'BATCHMANAGEMENT_EDIT', 'BATCHMANAGEMENT_DELETE', 'BATCH_MANAGEMENT_VIEW', 'BATCH_MANAGEMENT_CREATE', 'BATCH_MANAGEMENT_EDIT', 'BATCH_MANAGEMENT_DELETE'] },
  { module: 'Production / Route Card', slugs: ['PRODUCTION_ROUTE_CARD_VIEW', 'PRODUCTION_ROUTE_CARD_CREATE', 'PRODUCTION_ROUTE_CARD_EDIT', 'PRODUCTION_ROUTE_CARD_DELETE'] },
  { module: 'Production / Route Card Line', slugs: ['PRODUCTION_ROUTE_CARD_LINE_VIEW', 'PRODUCTION_ROUTE_CARD_LINE_CREATE', 'PRODUCTION_ROUTE_CARD_LINE_EDIT', 'PRODUCTION_ROUTE_CARD_LINE_DELETE'] },
  { module: 'Production / Log Entry', slugs: ['PRODUCTION_LOG_ENTRY_VIEW', 'PRODUCTION_LOG_ENTRY_CREATE', 'PRODUCTION_LOG_ENTRY_EDIT', 'PRODUCTION_LOG_ENTRY_DELETE'] },
  { module: 'Production / Machine Schedule', slugs: ['PRODUCTION_MACHINE_SCHEDULE_VIEW', 'PRODUCTION_MACHINE_SCHEDULE_CREATE', 'PRODUCTION_MACHINE_SCHEDULE_EDIT', 'PRODUCTION_MACHINE_SCHEDULE_DELETE'] },
  { module: 'Production / Fixture Detail', slugs: ['PRODUCTION_FIXTURE_DETAIL_VIEW', 'PRODUCTION_FIXTURE_DETAIL_CREATE', 'PRODUCTION_FIXTURE_DETAIL_EDIT', 'PRODUCTION_FIXTURE_DETAIL_DELETE'] },
  { module: 'Production / Tools', slugs: ['PRODUCTION_TOOL_VIEW', 'PRODUCTION_TOOL_CREATE', 'PRODUCTION_TOOL_EDIT', 'PRODUCTION_TOOL_DELETE'] },

  // Maintenance
  { module: 'Maintenance / Machine Detail', slugs: ['MAINTENANCE_MACHINE_VIEW', 'MAINTENANCE_MACHINE_CREATE', 'MAINTENANCE_MACHINE_EDIT', 'MAINTENANCE_MACHINE_DELETE'] },
  { module: 'Maintenance / Planned Maintenance', slugs: ['MAINTENANCE_PLANNED_MAINTENANCE_VIEW', 'MAINTENANCE_PLANNED_MAINTENANCE_CREATE', 'MAINTENANCE_PLANNED_MAINTENANCE_EDIT', 'MAINTENANCE_PLANNED_MAINTENANCE_DELETE'] },
  { module: 'Maintenance / Maintenance Detail', slugs: ['MAINTENANCE_DETAIL_VIEW', 'MAINTENANCE_DETAIL_CREATE', 'MAINTENANCE_DETAIL_EDIT', 'MAINTENANCE_DETAIL_DELETE'] },
  { module: 'Maintenance / Spares Management', slugs: ['MAINTENANCE_SPARE_VIEW', 'MAINTENANCE_SPARE_CREATE', 'MAINTENANCE_SPARE_EDIT', 'MAINTENANCE_SPARE_DELETE'] },

  // Quality
  { module: 'Quality / Quality Plan', slugs: ['QUALITY_PLAN_VIEW', 'QUALITY_PLAN_CREATE', 'QUALITY_PLAN_EDIT', 'QUALITY_PLAN_DELETE'] },
  { module: 'Quality / Incoming Inspection', slugs: ['QUALITY_INCOMING_INSPECTION_VIEW', 'QUALITY_INCOMING_INSPECTION_CREATE', 'QUALITY_INCOMING_INSPECTION_EDIT', 'QUALITY_INCOMING_INSPECTION_DELETE'] },
  { module: 'Quality / In-process Inspection', slugs: ['QUALITY_INPROCESS_INSPECTION_VIEW', 'QUALITY_INPROCESS_INSPECTION_CREATE', 'QUALITY_INPROCESS_INSPECTION_EDIT', 'QUALITY_INPROCESS_INSPECTION_DELETE'] },
  { module: 'Quality / Final Inspection', slugs: ['QUALITY_FINAL_INSPECTION_VIEW', 'QUALITY_FINAL_INSPECTION_CREATE', 'QUALITY_FINAL_INSPECTION_EDIT', 'QUALITY_FINAL_INSPECTION_DELETE'] },
  { module: 'Quality / FG Credits', slugs: ['QUALITY_FINAL_VIEW', 'QUALITY_FINAL_CREATE'] },
  { module: 'Quality / Non-Conformance', slugs: ['QUALITY_NCR_VIEW', 'QUALITY_NCR_CREATE', 'QUALITY_NCR_EDIT', 'QUALITY_NCR_DELETE'] },
  { module: 'Quality / Customer Complaint', slugs: ['QUALITY_CUSTOMER_COMPLAINT_VIEW', 'QUALITY_CUSTOMER_COMPLAINT_CREATE', 'QUALITY_CUSTOMER_COMPLAINT_EDIT', 'QUALITY_CUSTOMER_COMPLAINT_DELETE'] },
  { module: 'Quality / FAI Report', slugs: ['QUALITY_FAI_REPORT_VIEW', 'QUALITY_FAI_REPORT_CREATE', 'QUALITY_FAI_REPORT_EDIT', 'QUALITY_FAI_REPORT_DELETE'] },
  { module: 'Quality / Dimension Report', slugs: ['QUALITY_DIMENSION_REPORT_VIEW', 'QUALITY_DIMENSION_REPORT_CREATE', 'QUALITY_DIMENSION_REPORT_EDIT', 'QUALITY_DIMENSION_REPORT_DELETE'] },
  { module: 'Quality / Instrument', slugs: ['QUALITY_INSTRUMENT_VIEW', 'QUALITY_INSTRUMENT_CREATE', 'QUALITY_INSTRUMENT_EDIT', 'QUALITY_INSTRUMENT_DELETE'] },
  { module: 'Quality / Calibration Plan', slugs: ['QUALITY_CALIBRATION_PLAN_VIEW', 'QUALITY_CALIBRATION_PLAN_CREATE', 'QUALITY_CALIBRATION_PLAN_EDIT', 'QUALITY_CALIBRATION_PLAN_DELETE'] },
  { module: 'Quality / Traceability', slugs: ['QUALITY_TRACEABILITY_VIEW'] },

  // Training
  { module: 'Training / Categories', slugs: ['TRAINING_CATEGORY_VIEW', 'TRAINING_CATEGORY_CREATE', 'TRAINING_CATEGORY_EDIT', 'TRAINING_CATEGORY_DELETE'] },
  { module: 'Training / Items', slugs: ['TRAINING_ITEM_VIEW', 'TRAINING_ITEM_CREATE', 'TRAINING_ITEM_EDIT', 'TRAINING_ITEM_DELETE'] },
  { module: 'Training / Plans', slugs: ['TRAINING_PLAN_VIEW', 'TRAINING_PLAN_CREATE', 'TRAINING_PLAN_EDIT', 'TRAINING_PLAN_DELETE'] },
  { module: 'Training / Assignments', slugs: ['TRAINING_ASSIGNMENT_VIEW', 'TRAINING_ASSIGNMENT_CREATE', 'TRAINING_ASSIGNMENT_EDIT', 'TRAINING_ASSIGNMENT_DELETE'] },
  { module: 'Training / External Training', slugs: ['TRAINING_EXTERNAL_VIEW', 'TRAINING_EXTERNAL_CREATE', 'TRAINING_EXTERNAL_EDIT', 'TRAINING_EXTERNAL_DELETE'] },
  { module: 'Training / Skill Matrix', slugs: ['TRAINING_SKILL_MATRIX_VIEW', 'TRAINING_SKILL_MATRIX_CREATE', 'TRAINING_SKILL_MATRIX_EDIT', 'TRAINING_SKILL_MATRIX_DELETE'] },
  { module: 'Training / Competency', slugs: ['TRAINING_COMPETENCY_VIEW', 'TRAINING_COMPETENCY_CREATE', 'TRAINING_COMPETENCY_EDIT', 'TRAINING_COMPETENCY_DELETE'] },

  // Settings
  { module: 'Settings / Company', slugs: ['SETTINGS_COMPANY_MANAGE'] },
  { module: 'Settings / Theme', slugs: ['SETTINGS_THEME_MANAGE'] },
  { module: 'Settings / Notifications', slugs: ['SETTINGS_NOTIFICATION_MANAGE'] },
  { module: 'Settings / Name Configuration', slugs: ['SETTINGS_NAME_CONFIG_MANAGE'] },
  { module: 'Settings / Supplier Scope', slugs: ['SETTINGS_SUPPLIER_SCOPE_MANAGE'] },
  { module: 'Settings / Customer Segment', slugs: ['SETTINGS_CUSTOMER_SEGMENT_MANAGE'] },
  { module: 'Settings / Machine Types', slugs: ['SETTINGS_MACHINE_TYPE_MANAGE'] },
  { module: 'Settings / Matrix Skills', slugs: ['SETTINGS_SKILL_MATRIX_FIELD_VIEW', 'SETTINGS_SKILL_MATRIX_FIELD_MANAGE'] },
  { module: 'Settings / Backup', slugs: ['SETTINGS_BACKUP_VIEW', 'SETTINGS_BACKUP_MANAGE'] },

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
    'QUALITY_INCOMING_INSPECTION_VIEW', 'QUALITY_INCOMING_INSPECTION_CREATE', 'QUALITY_INCOMING_INSPECTION_EDIT', 'QUALITY_INCOMING_INSPECTION_DELETE',
    'QUALITY_NCR_VIEW', 'QUALITY_NCR_CREATE',
    'MATERIAL_STOCK_REGISTER_VIEW', 'MATERIAL_INWARD_VIEW',
  ],
  'procurement-officer': [
    'PURCHASE_ORDERS_VIEW', 'PURCHASE_ORDERS_CREATE', 'PURCHASE_ORDERS_EDIT',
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
  ],
}

async function seedPermissions() {
  const permMap = {}
  let created = 0
  let updated = 0

  for (const p of ALL_PERMISSIONS) {
    const [perm, wasCreated] = await Permission.findOrCreate({
      where: { slug: p.slug },
      defaults: p,
    })
    if (!wasCreated && (perm.module !== p.module || perm.name !== p.name)) {
      await perm.update({ name: p.name, module: p.module })
      updated++
    }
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
  console.log(`  Permissions created: ${created} new, ${updated} realigned (of ${ALL_PERMISSIONS.length} total)`)
  console.log(`  Role-permission links created: ${linksCreated}`)
}

if (require.main === module) {
  seedPermissions()
    .then(() => process.exit(0))
    .catch((err) => { console.error('Permission seed failed:', err); process.exit(1) })
}

module.exports = { seedPermissions }
