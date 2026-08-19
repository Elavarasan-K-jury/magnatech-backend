const { sequelize, Role, Permission, RolePermission } = require('../models')

const EXTRA_PERMISSIONS = [
  { name: 'Incoming Inspection View', slug: 'QUALITY_INCOMING_INSPECTION_VIEW', module: 'Quality' },
  { name: 'Incoming Inspection Create', slug: 'QUALITY_INCOMING_INSPECTION_CREATE', module: 'Quality' },
  { name: 'Incoming Inspection Edit', slug: 'QUALITY_INCOMING_INSPECTION_EDIT', module: 'Quality' },
  { name: 'Incoming Inspection Delete', slug: 'QUALITY_INCOMING_INSPECTION_DELETE', module: 'Quality' },
  { name: 'Stock Register View', slug: 'MATERIAL_STOCK_REGISTER_VIEW', module: 'Material Management' },
  { name: 'Stock Register Create', slug: 'MATERIAL_STOCK_REGISTER_CREATE', module: 'Material Management' },
  { name: 'Stock Register Edit', slug: 'MATERIAL_STOCK_REGISTER_EDIT', module: 'Material Management' },
  { name: 'Stock Register Delete', slug: 'MATERIAL_STOCK_REGISTER_DELETE', module: 'Material Management' },
  { name: 'Purchase Inward View', slug: 'PURCHASE_INWARD_VIEW', module: 'Material Management' },
  { name: 'Purchase Inward Create', slug: 'PURCHASE_INWARD_CREATE', module: 'Material Management' },
  { name: 'Purchase Inward Edit', slug: 'PURCHASE_INWARD_EDIT', module: 'Material Management' },
  { name: 'Purchase Inward Delete', slug: 'PURCHASE_INWARD_DELETE', module: 'Material Management' },
  { name: 'Rejection Return View', slug: 'REJECTION_RETURNS_VIEW', module: 'Material Management' },
  { name: 'Rejection Return Create', slug: 'REJECTION_RETURNS_CREATE', module: 'Material Management' },
  { name: 'Rejection Return Edit', slug: 'REJECTION_RETURNS_EDIT', module: 'Material Management' },
  { name: 'Rejection Return Delete', slug: 'REJECTION_RETURNS_DELETE', module: 'Material Management' },
  { name: 'Material Return View', slug: 'MATERIAL_RETURNS_VIEW', module: 'Material Management' },
  { name: 'Material Return Create', slug: 'MATERIAL_RETURNS_CREATE', module: 'Material Management' },
  { name: 'Material Return Edit', slug: 'MATERIAL_RETURNS_EDIT', module: 'Material Management' },
  { name: 'Material Return Delete', slug: 'MATERIAL_RETURNS_DELETE', module: 'Material Management' },
  { name: 'Material Returned Note View', slug: 'MATERIAL_RETURNED_NOTES_VIEW', module: 'Production' },
  { name: 'Material Returned Note Create', slug: 'MATERIAL_RETURNED_NOTES_CREATE', module: 'Production' },
  { name: 'Material Returned Note Edit', slug: 'MATERIAL_RETURNED_NOTES_EDIT', module: 'Production' },
  { name: 'Material Returned Note Delete', slug: 'MATERIAL_RETURNED_NOTES_DELETE', module: 'Production' },
]

const EXTRA_ROLE_PERMISSIONS = {
  'qa-inspector': [
    'QUALITY_INCOMING_INSPECTION_VIEW', 'QUALITY_INCOMING_INSPECTION_CREATE',
    'QUALITY_INCOMING_INSPECTION_EDIT', 'QUALITY_INCOMING_INSPECTION_DELETE',
    'PURCHASE_INWARD_VIEW', 'MATERIAL_STOCK_REGISTER_VIEW',
    'REJECTION_RETURNS_VIEW', 'REJECTION_RETURNS_CREATE', 'REJECTION_RETURNS_EDIT',
    'MATERIAL_RETURNS_VIEW',
  ],
  'procurement-officer': [
    'PURCHASE_INWARD_VIEW', 'PURCHASE_INWARD_CREATE', 'PURCHASE_INWARD_EDIT',
    'MATERIAL_STOCK_REGISTER_VIEW', 'REJECTION_RETURNS_VIEW', 'REJECTION_RETURNS_CREATE',
  ],
  'shop-floor-supervisor': ['MATERIAL_STOCK_REGISTER_VIEW'],
  'program-manager': ['MATERIAL_STOCK_REGISTER_VIEW'],
}

async function seedPermissions() {
  const permMap = {}
  for (const p of EXTRA_PERMISSIONS) {
    const [perm] = await Permission.findOrCreate({ where: { slug: p.slug }, defaults: p })
    permMap[p.slug] = perm
  }

  let created = 0
  for (const [roleSlug, slugs] of Object.entries(EXTRA_ROLE_PERMISSIONS)) {
    const role = await Role.findOne({ where: { slug: roleSlug } })
    if (!role) {
      console.log(`  Role '${roleSlug}' not found, skipping`)
      continue
    }
    for (const slug of slugs) {
      const perm = permMap[slug]
      if (!perm) continue
      const [link, wasCreated] = await RolePermission.findOrCreate({
        where: { roleId: role.id, permissionId: perm.id },
        defaults: { roleId: role.id, permissionId: perm.id },
      })
      if (wasCreated) created++
    }
  }

  console.log('Permissions seeding completed successfully!')
  console.log(`  Permissions ensured: ${EXTRA_PERMISSIONS.length}`)
  console.log(`  Role-permission links created: ${created}`)
}

if (require.main === module) {
  seedPermissions()
    .then(() => process.exit(0))
    .catch((err) => { console.error('Permission seed failed:', err); process.exit(1) })
}

module.exports = { seedPermissions }
