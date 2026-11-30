const { OpenApiGeneratorV3 } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('../schemas')

const generator = new OpenApiGeneratorV3(registry.definitions)
const swaggerSpec = generator.generateDocument({
  openapi: '3.0.3',
  info: {
    title: 'Design & Development Service API',
    version: '1.0.0',
    description: 'Design and development control microservice for ERP',
  },
  servers: [{ url: '/api', description: 'Design Service API' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  security: [{ bearerAuth: [] }],
})

module.exports = { swaggerSpec }
