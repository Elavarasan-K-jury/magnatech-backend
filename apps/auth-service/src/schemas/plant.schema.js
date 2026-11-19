const { z } = require('zod')
const { registry } = require('./registry')
const { ErrorResponse } = require('./common.schema')

const Plant = z.object({
  id: z.string().uuid(),
  name: z.string(),
  code: z.string(),
  address: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  pincode: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  gstNumber: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  isHeadquarters: z.boolean().optional(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
}).openapi('Plant')

const CreatePlantInput = z.object({
  name: z.string().min(1).max(200).openapi({ example: 'Pune Plant' }),
  code: z.string().min(1).max(50).openapi({ example: 'PL01' }),
  address: z.string().max(1000).nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  state: z.string().max(100).nullable().optional(),
  country: z.string().max(100).nullable().optional(),
  pincode: z.string().max(20).nullable().optional(),
  phone: z.string().max(30).nullable().optional(),
  email: z.string().email().max(200).nullable().optional(),
  gstNumber: z.string().max(50).nullable().optional(),
  isActive: z.boolean().optional(),
  isHeadquarters: z.boolean().optional(),
}).openapi('CreatePlantInput')

const UpdatePlantInput = CreatePlantInput.partial().openapi('UpdatePlantInput')

const TransferPlantsInput = z.object({
  plantIds: z.array(z.string().uuid()).min(1),
  primaryPlantId: z.string().uuid().nullable().optional(),
  effectiveAt: z.string().datetime().nullable().optional(),
  reason: z.string().max(1000).nullable().optional(),
}).openapi('TransferPlantsInput')

registry.registerPath({
  method: 'get',
  path: '/plants',
  tags: ['Plants'],
  summary: 'List plants',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'Plants',
      content: { 'application/json': { schema: z.object({ success: z.boolean(), message: z.string(), data: z.array(Plant) }) } },
    },
  },
})

registry.registerPath({
  method: 'post',
  path: '/plants',
  tags: ['Plants'],
  summary: 'Create a plant',
  security: [{ bearerAuth: [] }],
  request: { body: { content: { 'application/json': { schema: CreatePlantInput } } } },
  responses: {
    201: { description: 'Created', content: { 'application/json': { schema: Plant } } },
    400: { description: 'Validation error', content: { 'application/json': { schema: ErrorResponse } } },
  },
})

module.exports = { Plant, CreatePlantInput, UpdatePlantInput, TransferPlantsInput }
