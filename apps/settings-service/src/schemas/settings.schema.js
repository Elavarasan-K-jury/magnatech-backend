const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

const CreateSupplierScopeInput = z.object({
  name: z.string().min(1).openapi({ example: 'Raw Material' }),
  description: z.string().optional(),
  isActive: z.boolean().optional().default(true),
}).openapi('CreateSupplierScopeInput')

const UpdateSupplierScopeInput = CreateSupplierScopeInput.partial().openapi('UpdateSupplierScopeInput')

const CreateCustomerSegmentInput = z.object({
  name: z.string().min(1).openapi({ example: 'Aerospace' }),
  description: z.string().optional(),
  isActive: z.boolean().optional().default(true),
}).openapi('CreateCustomerSegmentInput')

const UpdateCustomerSegmentInput = CreateCustomerSegmentInput.partial().openapi('UpdateCustomerSegmentInput')

registry.register('CreateSupplierScopeInput', CreateSupplierScopeInput)
registry.register('CreateCustomerSegmentInput', CreateCustomerSegmentInput)

module.exports = {
  CreateSupplierScopeInput, UpdateSupplierScopeInput,
  CreateCustomerSegmentInput, UpdateCustomerSegmentInput,
}