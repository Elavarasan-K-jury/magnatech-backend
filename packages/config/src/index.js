const dotenv = require('dotenv')
const path = require('path')

dotenv.config({ path: path.resolve(__dirname, '../../../.env') })

const nodeEnv = process.env.NODE_ENV || 'development'

const DEV_DEFAULTS = {
  JWT_SECRET: 'dev-secret',
  INTERNAL_API_KEY: 'dev-internal-key',
  ENCRYPTION_KEY: null,
}

const REQUIRED_IN_PRODUCTION = [
  { key: 'JWT_SECRET', dev: DEV_DEFAULTS.JWT_SECRET },
  { key: 'INTERNAL_API_KEY', dev: DEV_DEFAULTS.INTERNAL_API_KEY },
  { key: 'ENCRYPTION_KEY', dev: null },
]

if (nodeEnv === 'production') {
  const missing = REQUIRED_IN_PRODUCTION.filter(({ key, dev }) => {
    const v = process.env[key]
    if (!v || v.trim() === '') return true
    if (dev && v === dev) return true
    return false
  })
  if (missing.length > 0) {
    throw new Error(
      `[config] Refusing to boot in production: missing or default-valued env vars: ${missing.map((m) => m.key).join(', ')}. ` +
      'Set explicit values before starting the service.'
    )
  }
}

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  name: process.env.DB_NAME || 'aerospace_erp',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
}

const jwtConfig = {
  secret: process.env.JWT_SECRET || DEV_DEFAULTS.JWT_SECRET,
  accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '1d',
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
}

const kafkaConfig = {
  broker: process.env.KAFKA_BROKER || 'localhost:9092',
  clientId: process.env.KAFKA_CLIENT_ID || 'aerospace-erp',
}

const redisConfig = {
  url: process.env.REDIS_URL || 'redis://localhost:6379',
}

const internalApiKey = process.env.INTERNAL_API_KEY || DEV_DEFAULTS.INTERNAL_API_KEY

const boolEnv = (key, def = false) => {
  const v = process.env[key]
  if (v === undefined || v === '') return def
  return String(v).toLowerCase() === 'true'
}

// Deployment capability flags. These describe what this installation is
// licensed/configured to expose, independent of the plan-feature licence
// system. MULTI_LEVEL_ORG controls the multi-plant/facility module.
const rawMultiLevelOrg = process.env.MULTI_LEVEL_ORG == null
  ? ''
  : String(process.env.MULTI_LEVEL_ORG).trim().toLowerCase()
if (rawMultiLevelOrg && !['true', 'false'].includes(rawMultiLevelOrg)) {
  throw new Error('[config] MULTI_LEVEL_ORG must be either "true" or "false".')
}
if (nodeEnv === 'production' && !rawMultiLevelOrg) {
  throw new Error('[config] MULTI_LEVEL_ORG must be explicitly set to "true" or "false" in production.')
}
const features = {
  multiLevelOrg: rawMultiLevelOrg === '' ? true : rawMultiLevelOrg === 'true',
}

const licenseGuard = {
  enabled: boolEnv('LICENSE_GUARD_ENABLED', false),
  urls: (process.env.MASTER_CONTROLLER_URLS || process.env.MASTER_CONTROLLER_URL || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean),
  credentialId: process.env.DEVICE_CREDENTIAL_ID || null,
  credentialSecret: process.env.DEVICE_CREDENTIAL_SECRET || null,
  refreshIntervalMs: parseInt(process.env.LICENSE_REFRESH_INTERVAL_MS || '60000', 10),
  strictTls: boolEnv('LICENSE_STRICT_TLS', false),
  // PEM (literal \n allowed) or file path to the MC CA/cert — used as the only
  // trusted issuer when LICENSE_STRICT_TLS=true (certificate pinning).
  caPin: process.env.LICENSE_MC_CA || '',
  redisUrl: process.env.LICENSE_REDIS_URL || (process.env.REDIS_URL || 'redis://localhost:6379'),
  auditEnabled: boolEnv('LICENSE_AUDIT_ENABLED', false),
  seatEnforce: boolEnv('LICENSE_SEAT_ENFORCE', false),
  metricsEnabled: boolEnv('LICENSE_METRICS_ENABLED', false),
  portalUrl: process.env.MC_PORTAL_URL || null,
  // Air-gapped mode (#35): when set, verdicts load from this signed claims
  // bundle (issued by MC `GET /api/exports/airgap/{id}`) instead of HTTP.
  airgapFile: process.env.LICENSE_AIRGAP_FILE || '',
}
// The guard only engages when switched on AND fully configured; anything less
// is treated as "licence system off" (see licence.md §12 — clean disable).
// Air-gapped sites (#35) configure LICENSE_AIRGAP_FILE instead of MC URLs +
// device credential.
licenseGuard.active = Boolean(
  licenseGuard.enabled &&
    ((licenseGuard.urls.length > 0 && licenseGuard.credentialId && licenseGuard.credentialSecret) ||
      licenseGuard.airgapFile)
)

if (nodeEnv === 'production' && licenseGuard.enabled && !licenseGuard.active) {
  throw new Error(
    '[config] Refusing to boot in production: LICENSE_GUARD_ENABLED=true but ' +
      'MASTER_CONTROLLER_URLS / DEVICE_CREDENTIAL_ID / DEVICE_CREDENTIAL_SECRET is missing ' +
      '(and LICENSE_AIRGAP_FILE is unset). Set them or LICENSE_GUARD_ENABLED=false.'
  )
}

// Fallback support channel for ERP-only installs (no Master Controller): when
// the support proxy has no MC behind it, the widget offers this WhatsApp line
// instead of a dead form. E.164 digits with optional '+' (e.g. +919876543210).
const supportConfig = {
  whatsappNumber: (process.env.SUPPORT_WHATSAPP_NUMBER || '').trim() || null,
}

const authServiceConfig = {
  port: parseInt(process.env.AUTH_SERVICE_PORT || '4001', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  redis: redisConfig,
  internalApiKey,
}

const fileServiceConfig = {
  port: parseInt(process.env.FILE_SERVICE_PORT || '4003', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  internalApiKey,
}

const materialServiceConfig = {
  port: parseInt(process.env.MATERIAL_SERVICE_PORT || '4004', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  internalApiKey,
}

const salesServiceConfig = {
  port: parseInt(process.env.SALES_SERVICE_PORT || '4005', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  internalApiKey,
}

const engineeringServiceConfig = {
  port: parseInt(process.env.ENGINEERING_SERVICE_PORT || '4006', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  internalApiKey,
}

const productionServiceConfig = {
  port: parseInt(process.env.PRODUCTION_SERVICE_PORT || '4007', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  internalApiKey,
}

const maintenanceServiceConfig = {
  port: parseInt(process.env.MAINTENANCE_SERVICE_PORT || '4008', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  internalApiKey,
}

const qualityServiceConfig = {
  port: parseInt(process.env.QUALITY_SERVICE_PORT || '4009', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  internalApiKey,
}

const settingsServiceConfig = {
  port: parseInt(process.env.SETTINGS_SERVICE_PORT || '4010', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  internalApiKey,
}

const trainingServiceConfig = {
  port: parseInt(process.env.TRAINING_SERVICE_PORT || '4011', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  internalApiKey,
}

const notificationServiceConfig = {
  port: parseInt(process.env.NOTIFICATION_SERVICE_PORT || '4012', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  redis: redisConfig,
  internalApiKey,
}

const designServiceConfig = {
  port: parseInt(process.env.DESIGN_SERVICE_PORT || '4013', 10),
  nodeEnv,
  db: dbConfig,
  jwt: jwtConfig,
  kafka: kafkaConfig,
  internalApiKey,
}

const gatewayConfig = {
  port: parseInt(process.env.GATEWAY_PORT || '4000', 10),
  nodeEnv,
  redis: redisConfig,
  jwt: jwtConfig,
  internalApiKey,
  authServicePort: parseInt(process.env.AUTH_SERVICE_PORT || '4001', 10),
  fileServicePort: parseInt(process.env.FILE_SERVICE_PORT || '4003', 10),
  materialServicePort: parseInt(process.env.MATERIAL_SERVICE_PORT || '4004', 10),
  salesServicePort: parseInt(process.env.SALES_SERVICE_PORT || '4005', 10),
  engineeringServicePort: parseInt(process.env.ENGINEERING_SERVICE_PORT || '4006', 10),
  productionServicePort: parseInt(process.env.PRODUCTION_SERVICE_PORT || '4007', 10),
  maintenanceServicePort: parseInt(process.env.MAINTENANCE_SERVICE_PORT || '4008', 10),
  qualityServicePort: parseInt(process.env.QUALITY_SERVICE_PORT || '4009', 10),
  settingsServicePort: parseInt(process.env.SETTINGS_SERVICE_PORT || '4010', 10),
  trainingServicePort: parseInt(process.env.TRAINING_SERVICE_PORT || '4011', 10),
  notificationServicePort: parseInt(process.env.NOTIFICATION_SERVICE_PORT || '4012', 10),
  designServicePort: parseInt(process.env.DESIGN_SERVICE_PORT || '4013', 10),
  licenseGuard,
}

// Every service receives the deployment feature flags so its auth middleware
// can enforce single-plant mode consistently.
for (const cfg of [
  authServiceConfig, fileServiceConfig, materialServiceConfig, salesServiceConfig,
  engineeringServiceConfig, productionServiceConfig, maintenanceServiceConfig,
  qualityServiceConfig, settingsServiceConfig, trainingServiceConfig,
  notificationServiceConfig, designServiceConfig, gatewayConfig,
]) {
  cfg.features = features
}

module.exports = { features, licenseGuard, supportConfig, authServiceConfig, fileServiceConfig, materialServiceConfig, salesServiceConfig, engineeringServiceConfig, productionServiceConfig, maintenanceServiceConfig, qualityServiceConfig, settingsServiceConfig, trainingServiceConfig, notificationServiceConfig, designServiceConfig, gatewayConfig, dbConfig, jwtConfig, kafkaConfig, redisConfig, internalApiKey }
