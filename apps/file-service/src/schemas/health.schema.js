const { z } = require('zod')
const { registry } = require('./registry')

const HealthResponse = z.object({
  status: z.string().openapi({ example: 'ok' }),
  service: z.string().openapi({ example: 'file-service' }),
  timestamp: z.string().openapi({ format: 'date-time' }),
}).openapi('HealthResponse')

registry.registerPath({
  method: 'get',
  path: '/health',
  tags: ['System'],
  summary: 'Health check endpoint',
  responses: {
    200: {
      description: 'Service is healthy',
      content: { 'application/json': { schema: HealthResponse } },
    },
  },
})

module.exports = { HealthResponse }
