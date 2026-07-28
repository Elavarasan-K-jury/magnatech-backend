const { OpenApiGeneratorV3 } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('../schemas')

const generator = new OpenApiGeneratorV3(registry.definitions)
const swaggerSpec = generator.generateDocument({
  openapi: '3.0.3',
  info: {
    title: 'Production Service API',
    version: '1.0.0',
    description: 'Production microservice for Aerospace ERP',
  },
  servers: [{ url: '/api', description: 'Production Service API' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  security: [{ bearerAuth: [] }],
})

module.exports = { swaggerSpec }
