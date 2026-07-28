const { z } = require('zod')
const { registry } = require('./registry')

const ApiResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.unknown().optional(),
}).openapi('ApiResponse')

const ErrorResponse = z.object({
  success: z.boolean(),
  message: z.string(),
}).openapi('ErrorResponse')

module.exports = { ApiResponse, ErrorResponse }
