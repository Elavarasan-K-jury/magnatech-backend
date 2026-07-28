const { config } = require('../config')
const { OpenApiGeneratorV3 } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('../schemas/registry')

require('../schemas')

const generator = new OpenApiGeneratorV3(registry.definitions)

const swaggerSpec = generator.generateDocument({
  openapi: '3.0.0',
  info: {
    title: 'Aerospace ERP - File Service',
    version: '1.0.0',
    description: 'File upload, download, and management microservice',
  },
  servers: [{ url: `http://localhost:${config.port}/api`, description: 'Development' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
})

module.exports = { swaggerSpec }
