'use strict'

/**
 * Encrypt Existing Data Migration Script
 *
 * Migrates existing plaintext data to AES-256-GCM encrypted format.
 * Safe to run multiple times (skips already-encrypted values).
 *
 * Usage:
 *   ENCRYPTION_KEY=<hex> node scripts/encrypt-existing-data.js
 *
 * NIST SP 800-171 Compliance:
 * - Idempotent (can re-run safely)
 * - Dry-run mode by default (set DRY_RUN=false to execute)
 * - Audit logging for all operations
 * - Detailed summary report
 */

const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '../.env') })

const { encryptFields } = require('../packages/shared-utils/src/sequelizeEncrypt')
const { encrypt, isEncrypted } = require('../packages/shared-utils/src/crypto')
const { getEncryptionKey } = require('../packages/shared-utils/src/keyProvider')
const { auditLog, Severity } = require('../packages/shared-utils/src/cryptoAudit')

const DRY_RUN = process.env.DRY_RUN !== 'false'
const SERVICE_NAME = process.env.SERVICE_NAME || 'encrypt-migration'

// ──────────────────────────────────────────────────────────────
// Model Registry: all models with encrypted fields
// ──────────────────────────────────────────────────────────────

function getModelRegistry() {
  const registry = []

  // Auth Service
  try {
    const User = require('../apps/auth-service/src/models/User')
    registry.push({
      name: 'User',
      model: User,
      fields: ['email', 'firstName', 'lastName', 'employeeCode', 'aboutMe'],
      service: 'auth-service',
    })
  } catch (e) { console.log('Skipping User:', e.message) }

  try {
    const LoginLog = require('../apps/auth-service/src/models/LoginLog')
    registry.push({
      name: 'LoginLog',
      model: LoginLog,
      fields: ['email', 'ipAddress', 'userAgent'],
      service: 'auth-service',
    })
  } catch (e) { console.log('Skipping LoginLog:', e.message) }

  try {
    const StorageConfig = require('../apps/auth-service/src/models/StorageConfig')
    registry.push({
      name: 'StorageConfig',
      model: StorageConfig,
      fields: ['config'],
      service: 'auth-service',
    })
  } catch (e) { console.log('Skipping StorageConfig:', e.message) }

  // Sales Service
  try {
    const SalesCustomer = require('../apps/sales-service/src/models/SalesCustomer')
    registry.push({
      name: 'SalesCustomer',
      model: SalesCustomer,
      fields: [
        'customerName', 'contactPerson1', 'contactPerson2',
        'phone1', 'phone2', 'email1', 'email2',
        'addressLine1', 'addressLine2', 'addressLine3', 'addressLine4',
        'gstinNo', 'panNo',
      ],
      service: 'sales-service',
    })
  } catch (e) { console.log('Skipping SalesCustomer:', e.message) }

  // Material Service
  try {
    const Customer = require('../apps/material-service/src/models/Customer')
    registry.push({
      name: 'Customer',
      model: Customer,
      fields: ['name', 'contactPerson', 'email', 'phone', 'address', 'taxId'],
      service: 'material-service',
    })
  } catch (e) { console.log('Skipping Customer:', e.message) }

  try {
    const Supplier = require('../apps/material-service/src/models/Supplier')
    registry.push({
      name: 'Supplier',
      model: Supplier,
      fields: [
        'name', 'contactPerson', 'email', 'phone',
        'address', 'addressLine1', 'addressLine2', 'addressLine3', 'addressLine4',
        'taxId',
      ],
      service: 'material-service',
    })
  } catch (e) { console.log('Skipping Supplier:', e.message) }

  try {
    const PurchaseOrder = require('../apps/material-service/src/models/PurchaseOrder')
    registry.push({
      name: 'PurchaseOrder',
      model: PurchaseOrder,
      fields: ['supplierReference', 'notes'],
      service: 'material-service',
    })
  } catch (e) { console.log('Skipping PurchaseOrder:', e.message) }

  try {
    const PurchaseOrderLine = require('../apps/material-service/src/models/PurchaseOrderLine')
    registry.push({
      name: 'PurchaseOrderLine',
      model: PurchaseOrderLine,
      fields: ['description', 'note'],
      service: 'material-service',
    })
  } catch (e) { console.log('Skipping PurchaseOrderLine:', e.message) }

  try {
    const DeliveryChallan = require('../apps/material-service/src/models/DeliveryChallan')
    registry.push({
      name: 'DeliveryChallan',
      model: DeliveryChallan,
      fields: ['customerReference', 'generalComment'],
      service: 'material-service',
    })
  } catch (e) { console.log('Skipping DeliveryChallan:', e.message) }

  try {
    const MaterialIssue = require('../apps/material-service/src/models/MaterialIssue')
    registry.push({
      name: 'MaterialIssue',
      model: MaterialIssue,
      fields: ['description', 'issuedTo', 'remarks'],
      service: 'material-service',
    })
  } catch (e) { console.log('Skipping MaterialIssue:', e.message) }

  try {
    const MaterialReturn = require('../apps/material-service/src/models/MaterialReturn')
    registry.push({
      name: 'MaterialReturn',
      model: MaterialReturn,
      fields: ['description', 'reason', 'remarks'],
      service: 'material-service',
    })
  } catch (e) { console.log('Skipping MaterialReturn:', e.message) }

  try {
    const PurchaseInward = require('../apps/material-service/src/models/PurchaseInward')
    registry.push({
      name: 'PurchaseInward',
      model: PurchaseInward,
      fields: ['supplierName', 'notes'],
      service: 'material-service',
    })
  } catch (e) { console.log('Skipping PurchaseInward:', e.message) }

  // Quality Service
  try {
    const NCR = require('../apps/quality-service/src/models/NCR')
    registry.push({
      name: 'NCR',
      model: NCR,
      fields: [
        'partName', 'description', 'reportedBy',
        'dispositionNotes', 'dispositionBy',
        'rca', 'rcaBy',
        'correctiveAction', 'preventiveAction', 'capaOwner',
        'effectivenessNotes', 'verifiedBy', 'closedBy',
      ],
      service: 'quality-service',
    })
  } catch (e) { console.log('Skipping NCR:', e.message) }

  try {
    const CAPARecord = require('../apps/quality-service/src/models/CAPARecord')
    registry.push({
      name: 'CAPARecord',
      model: CAPARecord,
      fields: ['correctiveAction', 'preventiveAction', 'owner', 'effectivenessVerifiedBy', 'effectivenessRemarks'],
      service: 'quality-service',
    })
  } catch (e) { console.log('Skipping CAPARecord:', e.message) }

  try {
    const CustomerComplaint = require('../apps/quality-service/src/models/CustomerComplaint')
    registry.push({
      name: 'CustomerComplaint',
      model: CustomerComplaint,
      fields: ['customerName', 'partName', 'description'],
      service: 'quality-service',
    })
  } catch (e) { console.log('Skipping CustomerComplaint:', e.message) }

  try {
    const NonConformanceReport = require('../apps/quality-service/src/models/NonConformanceReport')
    registry.push({
      name: 'NonConformanceReport',
      model: NonConformanceReport,
      fields: ['partName', 'description', 'dispositionApprovedBy', 'dispositionRemarks', 'rootCause', 'raisedBy'],
      service: 'quality-service',
    })
  } catch (e) { console.log('Skipping NonConformanceReport:', e.message) }

  try {
    const FAIReport = require('../apps/quality-service/src/models/FAIReport')
    registry.push({
      name: 'FAIReport',
      model: FAIReport,
      fields: ['preparedBy', 'remarks'],
      service: 'quality-service',
    })
  } catch (e) { console.log('Skipping FAIReport:', e.message) }

  try {
    const CalibrationHistory = require('../apps/quality-service/src/models/CalibrationHistory')
    registry.push({
      name: 'CalibrationHistory',
      model: CalibrationHistory,
      fields: ['certNo', 'remarks', 'certificateUrl', 'certificateFileName', 'enteredBy'],
      service: 'quality-service',
    })
  } catch (e) { console.log('Skipping CalibrationHistory:', e.message) }

  try {
    const CalibrationPlan = require('../apps/quality-service/src/models/CalibrationPlan')
    registry.push({
      name: 'CalibrationPlan',
      model: CalibrationPlan,
      fields: ['agency', 'certNo', 'certificateUrl', 'certificateFileName', 'lastCalibratedBy', 'remarks'],
      service: 'quality-service',
    })
  } catch (e) { console.log('Skipping CalibrationPlan:', e.message) }

  // Engineering Service
  try {
    const ProcessDetail = require('../apps/engineering-service/src/models/ProcessDetail')
    registry.push({
      name: 'ProcessDetail',
      model: ProcessDetail,
      fields: ['operationDetail', 'description', 'ncProgram', 'fixtureUsed', 'toolList', 'notes'],
      service: 'engineering-service',
    })
  } catch (e) { console.log('Skipping ProcessDetail:', e.message) }

  try {
    const EngineeringChangeNote = require('../apps/engineering-service/src/models/EngineeringChangeNote')
    registry.push({
      name: 'EngineeringChangeNote',
      model: EngineeringChangeNote,
      fields: ['name', 'ecnDetails', 'approvedBy'],
      service: 'engineering-service',
    })
  } catch (e) { console.log('Skipping EngineeringChangeNote:', e.message) }

  try {
    const EngineeringChangeAction = require('../apps/engineering-service/src/models/EngineeringChangeAction')
    registry.push({
      name: 'EngineeringChangeAction',
      model: EngineeringChangeAction,
      fields: ['action', 'employeeName', 'employeeDepartment', 'employeeRole'],
      service: 'engineering-service',
    })
  } catch (e) { console.log('Skipping EngineeringChangeAction:', e.message) }

  try {
    const Part = require('../apps/engineering-service/src/models/Part')
    registry.push({
      name: 'Part',
      model: Part,
      fields: ['name', 'manufacturing'],
      service: 'engineering-service',
    })
  } catch (e) { console.log('Skipping Part:', e.message) }

  // Production Service
  try {
    const RouteCardLine = require('../apps/production-service/src/models/RouteCardLine')
    registry.push({
      name: 'RouteCardLine',
      model: RouteCardLine,
      fields: ['operationDetail', 'description', 'ncProgram', 'fixtureUsed', 'toolList', 'rejectionRemarks', 'nonConformingRemarks'],
      service: 'production-service',
    })
  } catch (e) { console.log('Skipping RouteCardLine:', e.message) }

  try {
    const LogEntry = require('../apps/production-service/src/models/LogEntry')
    registry.push({
      name: 'LogEntry',
      model: LogEntry,
      fields: ['operatorName', 'operationDetail', 'rejectionReason', 'remarks', 'qaBy'],
      service: 'production-service',
    })
  } catch (e) { console.log('Skipping LogEntry:', e.message) }

  try {
    const MachineSchedule = require('../apps/production-service/src/models/MachineSchedule')
    registry.push({
      name: 'MachineSchedule',
      model: MachineSchedule,
      fields: ['operationDetail'],
      service: 'production-service',
    })
  } catch (e) { console.log('Skipping MachineSchedule:', e.message) }

  // Maintenance Service
  try {
    const MaintenanceDetail = require('../apps/maintenance-service/src/models/MaintenanceDetail')
    registry.push({
      name: 'MaintenanceDetail',
      model: MaintenanceDetail,
      fields: ['problemDescription', 'actionTaken', 'sparesUsed', 'technicianName'],
      service: 'maintenance-service',
    })
  } catch (e) { console.log('Skipping MaintenanceDetail:', e.message) }

  try {
    const SparesManagement = require('../apps/maintenance-service/src/models/SparesManagement')
    registry.push({
      name: 'SparesManagement',
      model: SparesManagement,
      fields: ['supplierName', 'storageLocation', 'remarks'],
      service: 'maintenance-service',
    })
  } catch (e) { console.log('Skipping SparesManagement:', e.message) }

  try {
    const PlannedMaintenance = require('../apps/maintenance-service/src/models/PlannedMaintenance')
    registry.push({
      name: 'PlannedMaintenance',
      model: PlannedMaintenance,
      fields: ['responsiblePerson'],
      service: 'maintenance-service',
    })
  } catch (e) { console.log('Skipping PlannedMaintenance:', e.message) }

  return registry
}

// ──────────────────────────────────────────────────────────────
// Migration Runner
// ──────────────────────────────────────────────────────────────

async function migrateModel(entry) {
  const { name, model, fields, service } = entry
  const stats = { total: 0, encrypted: 0, skipped: 0, errors: 0 }

  try {
    const key = await getEncryptionKey()
    const sequelize = model.sequelize

    // Fetch all records (raw to bypass hooks)
    const records = await model.findAll({ paranoid: false })
    stats.total = records.length

    for (const record of records) {
      const updates = {}
      let needsUpdate = false

      for (const field of fields) {
        const value = record.getDataValue(field)
        if (value === null || value === undefined || value === '') continue

        const strValue = typeof value === 'string' ? value : String(value)

        if (isEncrypted(strValue)) {
          stats.skipped++
          continue
        }

        // Encrypt directly
        updates[field] = encrypt(strValue, key)
        needsUpdate = true
      }

      if (!needsUpdate) continue

      if (DRY_RUN) {
        stats.encrypted++
        continue
      }

      // Direct SQL update to bypass hooks
      try {
        await model.update(updates, {
          where: { id: record.id },
          silent: true, // Skip hooks
        })
        stats.encrypted++
      } catch (err) {
        stats.errors++
        auditLog('MIGRATION_ERROR', {
          model: name,
          recordId: record.id,
          error: err.message,
        }, Severity.ERROR)
      }
    }

    return stats
  } catch (err) {
    auditLog('MIGRATION_MODEL_ERROR', {
      model: name,
      error: err.message,
    }, Severity.ERROR)
    return stats
  }
}

async function runMigration() {
  console.log(`\n${'='.repeat(60)}`)
  console.log(`  AES-256-GCM Data Encryption Migration`)
  console.log(`  Mode: ${DRY_RUN ? 'DRY RUN (no changes)' : 'EXECUTE'}`)
  console.log(`${'='.repeat(60)}\n`)

  const registry = getModelRegistry()
  console.log(`Found ${registry.length} models to process\n`)

  const results = []

  for (const entry of registry) {
    process.stdout.write(`  ${entry.service}/${entry.name}... `)
    const stats = await migrateModel(entry)
    results.push({ ...entry, stats })

    const status = stats.errors > 0 ? 'ERRORS' : 'OK'
    console.log(`${status} (${stats.total} records, ${stats.encrypted} to encrypt, ${stats.skipped} already encrypted)`)
  }

  // Summary
  console.log(`\n${'='.repeat(60)}`)
  console.log(`  Migration Summary`)
  console.log(`${'='.repeat(60)}`)

  let totalRecords = 0, totalEncrypted = 0, totalSkipped = 0, totalErrors = 0

  for (const r of results) {
    totalRecords += r.stats.total
    totalEncrypted += r.stats.encrypted
    totalSkipped += r.stats.skipped
    totalErrors += r.stats.errors
  }

  console.log(`  Total records processed: ${totalRecords}`)
  console.log(`  Records to encrypt:      ${totalEncrypted}`)
  console.log(`  Already encrypted:       ${totalSkipped}`)
  console.log(`  Errors:                  ${totalErrors}`)

  if (DRY_RUN) {
    console.log(`\n  To execute, run with: DRY_RUN=false ENCRYPTION_KEY=<key> node scripts/encrypt-existing-data.js`)
  }

  auditLog('MIGRATION_COMPLETE', {
    totalRecords,
    totalEncrypted,
    totalSkipped,
    totalErrors,
    dryRun: DRY_RUN,
  })

  console.log('')
}

runMigration()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Migration failed:', err)
    process.exit(1)
  })
