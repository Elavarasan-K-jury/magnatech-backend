const sequelize = require('../config/database')
const EngineeringChangeNote = require('../models/EngineeringChangeNote')
const EngineeringChangeAction = require('../models/EngineeringChangeAction')

function daysFromNow(days) {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

function hoursAgo(hours) {
  const d = new Date()
  d.setHours(d.getHours() - hours)
  return d
}

async function getAssignees() {
  const [users] = await sequelize.query(
    `SELECT u.id, u.first_name, u.last_name, u.employee_code, d.name AS department, r.name AS role
       FROM users u
       JOIN departments d ON d.id = u.department_id
       JOIN roles r ON r.id = u.role_id
      WHERE u.employee_code IN ('ENG-001', 'MFG-001', 'QA-001')
      ORDER BY u.employee_code`
  )
  return users.map((u) => ({
    employeeId: u.id,
    employeeName: `${u.first_name} ${u.last_name}`,
    employeeDepartment: u.department,
    employeeRole: u.role,
  }))
}

async function seedDemo() {
  await sequelize.authenticate()
  const [assignees, products] = await Promise.all([
    getAssignees(),
    sequelize.query(`SELECT id, product_no, name, revision FROM products WHERE product_no IN ('PRD-001', 'PRD-002', 'PRD-003') ORDER BY product_no`),
  ])
  const productRows = products[0]
  const byNo = Object.fromEntries(productRows.map((p) => [p.product_no, p]))
  const pick = (no) => byNo[no] || { id: no, product_no: no, name: no, revision: null }

  const demo = [
    {
      key: 'ECN-DEMO-001',
      date: daysFromNow(-7),
      product: pick('PRD-001'),
      name: 'Landing Gear Bracket - surface finish update',
      revision: 'A',
      ecnDetails: 'Update surface finish specification from Ra 3.2 to Ra 1.6 on the bracket mounting face.',
      approvalStatus: 'Pending',
      actions: [
        { targetDate: daysFromNow(-2), text: 'Revise the engineering drawing with the new surface finish specification.' },
        { targetDate: daysFromNow(-1), text: 'Update the manufacturing process sheet and tooling setup for the new finish.' },
        { targetDate: daysFromNow(3), text: 'Add an incoming inspection step to verify the Ra 1.6 finish on first articles.' },
      ],
    },
    {
      key: 'ECN-DEMO-002',
      date: daysFromNow(-4),
      product: pick('PRD-002'),
      name: 'Engine Mount Assembly - fastener torque change',
      revision: 'B',
      ecnDetails: 'Change the torque spec for the primary mounting bolts from 45 to 52 Nm for vibration resistance.',
      approvalStatus: 'Pending',
      actions: [
        { targetDate: daysFromNow(2), text: 'Update the assembly drawing and torque chart for the new 52 Nm spec.' },
        { targetDate: daysFromNow(4), text: 'Revise the assembly instruction sheet and tooling program for the new torque.' },
        { targetDate: daysFromNow(5), text: 'Add a torque verification checkpoint to the quality inspection plan.' },
      ],
      firstCompleted: true,
    },
    {
      key: 'ECN-DEMO-003',
      date: daysFromNow(-10),
      product: pick('PRD-003'),
      name: 'Wing Rib Section - material substitution',
      revision: 'A',
      ecnDetails: 'Substitute the rib material from AL-7075-T6 to AL-7050-T7451 to improve corrosion resistance.',
      approvalStatus: 'Approved',
      approvedBy: 'Sanjay M',
      approvedAt: hoursAgo(6),
      actions: [
        { targetDate: daysFromNow(-6), text: 'Update the bill of materials and engineering drawing for the material change.' },
        { targetDate: daysFromNow(-4), text: 'Set up the production line with the new material blanks and update programs.' },
        { targetDate: daysFromNow(-2), text: 'Update the quality test plan and certificates of conformance for the new alloy.' },
      ],
      allCompleted: true,
    },
  ]

  for (const d of demo) {
    const exists = await EngineeringChangeNote.findOne({ where: { ecnNo: d.key } })
    if (exists) {
      console.log(`SKIP ${d.key} (already exists)`)
      continue
    }
    const note = await EngineeringChangeNote.create({
      ecnNo: d.key,
      date: d.date,
      productId: d.product.id,
      productNo: d.product.product_no,
      name: d.name,
      revision: d.product.revision || d.revision,
      ecnDetails: d.ecnDetails,
      approvalStatus: d.approvalStatus,
      approvedBy: d.approvedBy || null,
      approvedAt: d.approvedAt || null,
    })
    await EngineeringChangeAction.bulkCreate(
      d.actions.map((a, i) => {
        const assignee = assignees[i % assignees.length]
        const completed = d.allCompleted || (d.firstCompleted && i === 0)
        return {
          ecnId: note.id,
          action: a.text,
          sequenceNo: i,
          employeeId: assignee.employeeId,
          employeeName: assignee.employeeName,
          employeeDepartment: assignee.employeeDepartment,
          employeeRole: assignee.employeeRole,
          targetDate: a.targetDate,
          status: completed ? 'Completed' : 'Pending',
          completedAt: completed ? hoursAgo((d.actions.length - i) * 14) : null,
        }
      })
    )
    console.log(`CREATED ${d.key} (${d.actions.length} actions, ${d.approvalStatus})`)
  }

  await sequelize.close()
  console.log('Demo ECN data seeded.')
}

seedDemo().catch((err) => {
  console.error('Seed failed:', err.message)
  process.exit(1)
})