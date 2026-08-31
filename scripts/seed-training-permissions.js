#!/usr/bin/env node
/**
 * Add Training module permissions to existing database.
 * Safe to run multiple times (idempotent).
 */
const { Permission } = require('../apps/auth-service/src/models')

const TRAINING_MODULES = [
  { name: 'Training Category', slugPrefix: 'TRAINING_CATEGORY', module: 'Training' },
  { name: 'Training Item', slugPrefix: 'TRAINING_ITEM', module: 'Training' },
  { name: 'Training Plan', slugPrefix: 'TRAINING_PLAN', module: 'Training' },
  { name: 'Training Assignment', slugPrefix: 'TRAINING_ASSIGNMENT', module: 'Training' },
]

const ACTIONS = ['VIEW', 'CREATE', 'EDIT', 'DELETE']

async function main() {
  let created = 0
  let skipped = 0

  for (const mod of TRAINING_MODULES) {
    for (const action of ACTIONS) {
      const slug = `${mod.slugPrefix}_${action}`
      const name = `${mod.name} ${action.charAt(0) + action.slice(1).toLowerCase()}`

      const existing = await Permission.findOne({ where: { slug } })
      if (existing) {
        skipped++
        continue
      }

      await Permission.create({
        name,
        slug,
        module: mod.module,
        description: null,
        isActive: true,
      })
      created++
      console.log(`  Created: ${slug}`)
    }
  }

  console.log(`\nTraining permissions: ${created} created, ${skipped} already existed`)
}

main()
  .then(() => process.exit(0))
  .catch((err) => { console.error(err); process.exit(1) })
