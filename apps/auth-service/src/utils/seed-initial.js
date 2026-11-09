const { sequelize, Department, Role, Permission, RolePermission, User } = require('../models')
const { seedPermissions } = require('./seed-permissions')
const { hashPassword } = require('@aerospace/shared-utils')

const DEPARTMENTS = [
  { name: 'Engineering', slug: 'engineering', description: 'Engineering department' },
  { name: 'Manufacturing', slug: 'manufacturing', description: 'Manufacturing department' },
  { name: 'Quality', slug: 'quality', description: 'Quality assurance department' },
  { name: 'Supply Chain', slug: 'supply-chain', description: 'Supply chain & procurement' },
  { name: 'Commercial', slug: 'commercial', description: 'Commercial & program management' },
  { name: 'Administration', slug: 'administration', description: 'System administration' },
]

const ROLES = [
  { name: 'Chief Engineer / PLM Manager', slug: 'chief-engineer', description: 'Approves ECNs, manages master part configurations', departmentSlug: 'engineering' },
  { name: 'Shop Floor Supervisor', slug: 'shop-floor-supervisor', description: 'Manages route cards, machine schedules', departmentSlug: 'manufacturing' },
  { name: 'Quality Assurance Inspector', slug: 'qa-inspector', description: 'Ingests CMM data, signs off FAI reports', departmentSlug: 'quality' },
  { name: 'Procurement Officer', slug: 'procurement-officer', description: 'Manages vendor purchase orders', departmentSlug: 'supply-chain' },
  { name: 'Program Manager', slug: 'program-manager', description: 'Tracks contract pricing, billing milestones', departmentSlug: 'commercial' },
  { name: 'System Administrator', slug: 'system-admin', description: 'Manages user access, RBAC, audit logs', departmentSlug: 'administration' },
]

const ADMIN_MODULES = ['Users', 'Departments', 'Roles', 'Permissions', 'AuditLogs']

const MATERIAL_MODULES = [
  'OrderRegister', 'PurchaseOrders', 'Vendors', 'MaterialInward',
  'QuarantineReview', 'BatchManagement', 'BatchTraceability',
  'DeliveryChallans', 'InventoryAllocation',
]

const NEW_MATERIAL_PERMISSIONS = [
  { name: 'Material Order Register Manage', slug: 'MATERIAL_ORDER_REGISTER_MANAGE', module: 'Material Management' },
  { name: 'Material Inward Manage', slug: 'MATERIAL_INWARD_MANAGE', module: 'Material Management' },
  { name: 'Material Batch Manage', slug: 'MATERIAL_BATCH_MANAGE', module: 'Material Management' },
  { name: 'Material DC Manage', slug: 'MATERIAL_DC_MANAGE', module: 'Material Management' },
  { name: 'Material PO Manage', slug: 'MATERIAL_PO_MANAGE', module: 'Material Management' },
  { name: 'Material PO Approve', slug: 'MATERIAL_PO_APPROVE', module: 'Material Management' },
  { name: 'Material Inventory View', slug: 'MATERIAL_INVENTORY_VIEW', module: 'Material Management' },
  { name: 'Material Dispatch View', slug: 'MATERIAL_DISPATCH_VIEW', module: 'Material Management' },
  { name: 'Material Challan View', slug: 'MATERIAL_CHALLAN_VIEW', module: 'Material Management' },
]

const MODULE_ACTIONS = [
  { name: 'Incoming Inspection', slugPrefix: 'QUALITY_INCOMING_INSPECTION', module: 'Quality' },
  { name: 'Stock Register', slugPrefix: 'MATERIAL_STOCK_REGISTER', module: 'Material Management' },
  { name: 'Purchase Inward', slugPrefix: 'PURCHASE_INWARD', module: 'Material Management' },
  { name: 'Rejection Return', slugPrefix: 'REJECTION_RETURNS', module: 'Material Management' },
  { name: 'Training Category', slugPrefix: 'TRAINING_CATEGORY', module: 'Training' },
  { name: 'Training Item', slugPrefix: 'TRAINING_ITEM', module: 'Training' },
  { name: 'Training Plan', slugPrefix: 'TRAINING_PLAN', module: 'Training' },
  { name: 'Training Assignment', slugPrefix: 'TRAINING_ASSIGNMENT', module: 'Training' },
]

const ACTIONS = ['VIEW', 'CREATE', 'EDIT', 'DELETE']

function generateModulePermissions() {
  const perms = []
  for (const mod of MODULE_ACTIONS) {
    for (const action of ACTIONS) {
      perms.push({
        name: `${mod.name} ${action.charAt(0) + action.slice(1).toLowerCase()}`,
        slug: `${mod.slugPrefix}_${action}`,
        module: mod.module,
      })
    }
  }
  return perms
}

function generateAdminPermissions() {
  const perms = []
  for (const mod of ADMIN_MODULES) {
    for (const action of ACTIONS) {
      perms.push({
        name: `${mod} ${action.charAt(0) + action.slice(1).toLowerCase()}`,
        slug: `${mod.toUpperCase().replace(/\s+/g, '_')}_${action}`,
        module: mod,
      })
    }
  }
  return perms
}

function generateMaterialPermissions() {
  const perms = []
  for (const mod of MATERIAL_MODULES) {
    for (const action of ACTIONS) {
      perms.push({
        name: `${mod.replace(/([A-Z])/g, ' $1').trim()} ${action.charAt(0) + action.slice(1).toLowerCase()}`,
        slug: `${mod.toUpperCase().replace(/\s+/g, '_')}_${action}`,
        module: `Materials / ${mod.replace(/([A-Z])/g, ' $1').trim()}`,
      })
    }
  }
  return perms
}

const DOMAIN_PERMISSIONS = [
  { name: 'All Access', slug: 'ALL_ACCESS', module: 'All' },
  { name: 'Part Config Write', slug: 'PART_CONFIG_WRITE', module: 'Engineering' },
  { name: 'ECN Approve', slug: 'ECN_APPROVE', module: 'Engineering' },
  { name: 'Drawing Release', slug: 'DRAWING_RELEASE', module: 'Engineering' },
  { name: 'Route Card Write', slug: 'ROUTE_CARD_WRITE', module: 'Manufacturing' },
  { name: 'Machine Schedule Manage', slug: 'MACHINE_SCHEDULE_MANAGE', module: 'Manufacturing' },
  { name: 'NC Report Create', slug: 'NC_REPORT_CREATE', module: 'Manufacturing' },
  { name: 'FAI Approve', slug: 'FAI_APPROVE', module: 'Quality' },
  { name: 'CMM Data Import', slug: 'CMM_DATA_IMPORT', module: 'Quality' },
  { name: 'Material Quarantine Override', slug: 'MATERIAL_QUARANTINE_OVERRIDE', module: 'Quality' },
  { name: 'PO Write', slug: 'PO_WRITE', module: 'Supply Chain' },
  { name: 'Supplier Manage', slug: 'SUPPLIER_MANAGE', module: 'Supply Chain' },
  { name: 'Pricing Read', slug: 'PRICING_READ', module: 'Commercial' },
  { name: 'Billing Queue Manage', slug: 'BILLING_QUEUE_MANAGE', module: 'Commercial' },
  { name: 'Commercial View', slug: 'COMMERCIAL_VIEW', module: 'Commercial' },
  { name: 'System Admin', slug: 'SYSTEM_ADMIN', module: 'Administration' },
  { name: 'RBAC Manage', slug: 'RBAC_MANAGE', module: 'Administration' },
  { name: 'Audit Log View', slug: 'AUDIT_LOG_VIEW', module: 'Administration' },
]

const PERMISSIONS = [...generateAdminPermissions(), ...generateMaterialPermissions(), ...DOMAIN_PERMISSIONS, ...NEW_MATERIAL_PERMISSIONS, ...generateModulePermissions()]

const ROLE_PERMISSIONS = {
  'chief-engineer': ['PART_CONFIG_WRITE', 'ECN_APPROVE', 'DRAWING_RELEASE'],
  'shop-floor-supervisor': ['ROUTE_CARD_WRITE', 'MACHINE_SCHEDULE_MANAGE', 'NC_REPORT_CREATE',
    'BATCH_MANAGEMENT_VIEW', 'BATCH_MANAGEMENT_CREATE', 'BATCH_TRACEABILITY_VIEW',
    'INVENTORY_ALLOCATION_VIEW', 'MATERIAL_INWARD_VIEW',
    'MATERIAL_BATCH_MANAGE', 'MATERIAL_STOCK_REGISTER_VIEW'],
  'qa-inspector': ['FAI_APPROVE', 'CMM_DATA_IMPORT', 'MATERIAL_QUARANTINE_OVERRIDE',
    'MATERIAL_INWARD_VIEW', 'QUARANTINE_REVIEW_VIEW', 'QUARANTINE_REVIEW_EDIT',
    'BATCH_TRACEABILITY_VIEW',
    'MATERIAL_INWARD_MANAGE', 'MATERIAL_INVENTORY_VIEW', 'MATERIAL_CHALLAN_VIEW',
    'QUALITY_INCOMING_INSPECTION_VIEW', 'QUALITY_INCOMING_INSPECTION_CREATE',
    'QUALITY_INCOMING_INSPECTION_EDIT', 'QUALITY_INCOMING_INSPECTION_DELETE',
    'PURCHASE_INWARD_VIEW', 'MATERIAL_STOCK_REGISTER_VIEW',
    'REJECTION_RETURNS_VIEW', 'REJECTION_RETURNS_CREATE', 'REJECTION_RETURNS_EDIT'],
  'procurement-officer': ['PO_WRITE', 'MATERIAL_INWARD_MANAGE', 'SUPPLIER_MANAGE',
    'ORDER_REGISTER_VIEW', 'ORDER_REGISTER_CREATE', 'PURCHASE_ORDERS_VIEW',
    'PURCHASE_ORDERS_CREATE', 'PURCHASE_ORDERS_EDIT', 'VENDORS_VIEW', 'VENDORS_CREATE',
    'VENDORS_EDIT', 'MATERIAL_INWARD_VIEW', 'MATERIAL_INWARD_CREATE',
    'DELIVERY_CHALLANS_VIEW', 'DELIVERY_CHALLANS_CREATE', 'DELIVERY_CHALLANS_EDIT',
    'BATCH_TRACEABILITY_VIEW', 'QUARANTINE_REVIEW_VIEW',
    'MATERIAL_ORDER_REGISTER_MANAGE', 'MATERIAL_PO_MANAGE', 'MATERIAL_PO_APPROVE',
    'MATERIAL_DC_MANAGE',
    'PURCHASE_INWARD_VIEW', 'PURCHASE_INWARD_CREATE', 'PURCHASE_INWARD_EDIT',
    'MATERIAL_STOCK_REGISTER_VIEW', 'REJECTION_RETURNS_VIEW', 'REJECTION_RETURNS_CREATE'],
  'program-manager': ['PRICING_READ', 'BILLING_QUEUE_MANAGE', 'COMMERCIAL_VIEW',
    'ORDER_REGISTER_VIEW', 'PURCHASE_ORDERS_VIEW', 'BATCH_TRACEABILITY_VIEW',
    'MATERIAL_INVENTORY_VIEW', 'MATERIAL_DISPATCH_VIEW', 'MATERIAL_CHALLAN_VIEW',
    'MATERIAL_STOCK_REGISTER_VIEW'],
  'system-admin': PERMISSIONS.map((p) => p.slug),
}

function getFutureDate(daysFromNow) {
  const d = new Date()
  d.setDate(d.getDate() + daysFromNow)
  return d.toISOString().slice(0, 10)
}

async function seed() {
  await sequelize.sync({ alter: true })

  const deptMap = {}
  for (const d of DEPARTMENTS) {
    const [row] = await Department.findOrCreate({ where: { slug: d.slug }, defaults: d })
    deptMap[d.slug] = row
  }

  const permMap = {}
  for (const p of PERMISSIONS) {
    const [row] = await Permission.findOrCreate({ where: { slug: p.slug }, defaults: p })
    permMap[p.slug] = row
  }

  const roleMap = {}
  for (const r of ROLES) {
    const [role] = await Role.findOrCreate({
      where: { slug: r.slug },
      defaults: {
        name: r.name, slug: r.slug, description: r.description, departmentId: deptMap[r.departmentSlug].id,
      },
    })
    roleMap[r.slug] = role

    const permSlugs = ROLE_PERMISSIONS[r.slug] || []
    for (const slug of permSlugs) {
      const perm = permMap[slug]
      if (!perm) continue
      const exists = await RolePermission.findOne({ where: { roleId: role.id, permissionId: perm.id } })
      if (!exists) {
        await RolePermission.create({ roleId: role.id, permissionId: perm.id })
      }
    }
  }

  const superAdminRole = roleMap['system-admin']
  const adminDept = deptMap['administration']

  const initialAdminPassword = process.env.INITIAL_ADMIN_PASSWORD
  if (process.env.NODE_ENV === 'production' && !initialAdminPassword) {
    throw new Error('INITIAL_ADMIN_PASSWORD must be set before seeding production')
  }
  const superAdminPassword = await hashPassword(initialAdminPassword || 'SuperAdmin@123')
  await User.findOrCreate({
    where: { email: 'sanjay.m@jurysoft.com' },
    defaults: {
      email: 'sanjay.m@jurysoft.com',
      passwordHash: superAdminPassword,
      firstName: 'Sanjay',
      lastName: 'M',
      employeeCode: 'SA-001',
      departmentId: adminDept.id,
      roleId: superAdminRole.id,
      isActive: true,
      isVerified: true,
      mustChangePassword: true,
      dateOfBirth: '1985-06-15',
    },
  })

  const samplePassword = await hashPassword('Temp@123456')
  const SAMPLE_USERS = [
    { email: 'alice@aerospace.com', firstName: 'Alice', lastName: 'Johnson', employeeCode: 'ENG-001', departmentSlug: 'engineering', roleSlug: 'chief-engineer', dateOfBirth: getFutureDate(5) },
    { email: 'bob@aerospace.com', firstName: 'Bob', lastName: 'Williams', employeeCode: 'MFG-001', departmentSlug: 'manufacturing', roleSlug: 'shop-floor-supervisor', dateOfBirth: getFutureDate(12) },
    { email: 'carol@aerospace.com', firstName: 'Carol', lastName: 'Davis', employeeCode: 'QA-001', departmentSlug: 'quality', roleSlug: 'qa-inspector', dateOfBirth: getFutureDate(20) },
    { email: 'dave@aerospace.com', firstName: 'Dave', lastName: 'Brown', employeeCode: 'SC-001', departmentSlug: 'supply-chain', roleSlug: 'procurement-officer', dateOfBirth: getFutureDate(3) },
    { email: 'eve@aerospace.com', firstName: 'Eve', lastName: 'Wilson', employeeCode: 'COM-001', departmentSlug: 'commercial', roleSlug: 'program-manager', dateOfBirth: getFutureDate(28) },
  ]

  for (const u of SAMPLE_USERS) {
    await User.findOrCreate({
      where: { email: u.email },
      defaults: {
        email: u.email,
        passwordHash: samplePassword,
        firstName: u.firstName,
        lastName: u.lastName,
        employeeCode: u.employeeCode,
        departmentId: deptMap[u.departmentSlug].id,
        roleId: roleMap[u.roleSlug].id,
        isActive: true,
        isVerified: true,
        mustChangePassword: true,
        dateOfBirth: u.dateOfBirth,
      },
    })
  }

  console.log('Seed completed successfully!')
  console.log(`  Departments: ${DEPARTMENTS.length}`)
  console.log(`  Roles: ${ROLES.length}`)
  console.log(`  Permissions: ${PERMISSIONS.length}`)
  console.log(`  Users: ${1 + SAMPLE_USERS.length}`)
  console.log('  Super Admin: sanjay.m@jurysoft.com / OTP: 282828')
  await seedPermissions()
}

if (require.main === module) {
  seed()
    .then(() => process.exit(0))
    .catch((err) => { console.error('Seed failed:', err); process.exit(1) })
}

module.exports = { seed }