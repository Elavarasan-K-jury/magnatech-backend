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

const gatewayConfig = {
  port: parseInt(process.env.GATEWAY_PORT || '4000', 10),
  nodeEnv,
  redis: redisConfig,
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
}

module.exports = { authServiceConfig, fileServiceConfig, materialServiceConfig, salesServiceConfig, engineeringServiceConfig, productionServiceConfig, maintenanceServiceConfig, qualityServiceConfig, settingsServiceConfig, trainingServiceConfig, notificationServiceConfig, gatewayConfig, dbConfig, jwtConfig, kafkaConfig, redisConfig, internalApiKey }
