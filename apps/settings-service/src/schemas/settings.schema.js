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

const UpdateNameConfigurationInput = z.object({
  configurations: z.array(z.object({
    key: z.string().min(1),
    displayName: z.string().min(1),
  })).openapi('UpdateNameConfigurationInput'),
}).openapi('UpdateNameConfigurationInput')

const CreateMachineTypeInput = z.object({
  name: z.string().min(1).openapi({ example: 'CNC' }),
  description: z.string().optional(),
  isActive: z.boolean().optional().default(true),
}).openapi('CreateMachineTypeInput')

const UpdateMachineTypeInput = CreateMachineTypeInput.partial().openapi('UpdateMachineTypeInput')

registry.register('CreateMachineTypeInput', CreateMachineTypeInput)

const UpdateCompanyInput = z.object({
  name: z.string().nullish(),
  address: z.string().nullish(),
  pincode: z.string().nullish(),
  state: z.string().nullish(),
  country: z.string().nullish(),
  logoUrl: z.string().nullish(),
  logoUrlDark: z.string().nullish(),
  gstNumber: z.string().nullish(),
  email: z.string().nullish(),
  phone: z.string().nullish(),
  facilityLabelSingular: z.string().min(1).max(50).optional(),
  facilityLabelPlural: z.string().min(1).max(50).optional(),
}).openapi('UpdateCompanyInput')

const CreateSkillMatrixFieldInput = z.object({
  name: z.string().min(1).openapi({ example: 'Skill Level' }),
  fieldType: z.enum(['number', 'text']).nullish().openapi({ example: 'number' }),
  sortOrder: z.number().int().nonnegative().nullish().openapi({ example: 0 }),
  isActive: z.boolean().nullish().openapi({ example: true }),
}).openapi('CreateSkillMatrixFieldInput')

const UpdateSkillMatrixFieldInput = CreateSkillMatrixFieldInput.partial().openapi('UpdateSkillMatrixFieldInput')

module.exports = {
  CreateSupplierScopeInput, UpdateSupplierScopeInput,
  CreateCustomerSegmentInput, UpdateCustomerSegmentInput,
  CreateMachineTypeInput, UpdateMachineTypeInput,
  UpdateNameConfigurationInput,
  UpdateCompanyInput,
  CreateSkillMatrixFieldInput, UpdateSkillMatrixFieldInput,
}