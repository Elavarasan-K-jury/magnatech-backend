#!/usr/bin/env node
'use strict'

const path = require('path')
require('dotenv').config({ path: path.resolve(__dirname, '../.env') })

const { MaterialIssue, MaterialRequirement, sequelize } = require('../apps/material-service/src/models')

sequelize.options.logging = false

const APPLY = process.argv.includes('--apply')

function statusFor(issued, required) {
  return issued >= required ? 'Issued' : issued > 0 ? 'Partial' : 'Open'
}

async function main() {
  let linked = 0
  let ambiguous = 0
  let unmatched = 0
  let recalculated = 0

  const unlinked = await MaterialIssue.findAll({
    where: { mrRequirementId: null },
    order: [['createdAt', 'ASC']],
  })

  for (const issue of unlinked) {
    if (!issue.mrNumber || !issue.partNumber) {
      unmatched += 1
      continue
    }

    const candidates = await MaterialRequirement.findAll({
      where: { mrNumber: issue.mrNumber, componentPartNo: issue.partNumber },
      order: [['createdAt', 'ASC']],
    })

    if (candidates.length === 1) {
      linked += 1
      console.log(`link ${issue.issueNo}: ${issue.mrNumber} / ${issue.partNumber} -> ${candidates[0].id}`)
      if (APPLY) await issue.update({ mrRequirementId: candidates[0].id })
    } else if (candidates.length > 1) {
      ambiguous += 1
      console.warn(`skip ${issue.issueNo}: ${issue.mrNumber} / ${issue.partNumber} matches ${candidates.length} requirements`)
    } else {
      unmatched += 1
      console.warn(`skip ${issue.issueNo}: no requirement for ${issue.mrNumber} / ${issue.partNumber}`)
    }
  }

  const requirements = await MaterialRequirement.findAll({ order: [['createdAt', 'ASC']] })
  for (const requirement of requirements) {
    const issuedSum = await MaterialIssue.sum('quantityIssued', {
      where: { mrRequirementId: requirement.id },
    })
    const issued = Number(issuedSum) || 0
    const required = Number(requirement.quantityTotal) || Number(requirement.quantityRequired) || 0
    const status = statusFor(issued, required)
    const oldIssued = Number(requirement.issuedQuantity) || 0

    if (oldIssued !== issued || requirement.status !== status) {
      recalculated += 1
      console.log(`recalc ${requirement.mrNumber || requirement.id} / ${requirement.componentPartNo}: ${oldIssued}/${requirement.status} -> ${issued}/${status}`)
      if (APPLY) await requirement.update({ issuedQuantity: issued, status })
    }
  }

  console.log('')
  console.log(`${APPLY ? 'Applied' : 'Dry run'} summary:`)
  console.log(`  issues linked: ${linked}`)
  console.log(`  requirements recalculated: ${recalculated}`)
  console.log(`  ambiguous issues: ${ambiguous}`)
  console.log(`  unmatched issues: ${unmatched}`)
  if (!APPLY) console.log('  re-run with --apply to save changes')
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => sequelize.close())
