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

const CreateDocumentSeriesInput = z.object({
  moduleKey: z.string().min(1).openapi({ example: 'material.rm_picklist' }),
  prefix: z.string().trim().max(60).regex(/^[A-Za-z0-9._/-]*$/, 'Only letters, numbers, ., _, / and - are allowed').nullish(),
  number: z.string().trim().min(1).max(30).regex(/^[0-9]+$/, 'Number must contain digits only').openapi({ example: '001' }),
  suffix: z.string().trim().max(60).regex(/^[A-Za-z0-9._/-]*$/, 'Only letters, numbers, ., _, / and - are allowed').nullish(),
}).openapi('CreateDocumentSeriesInput')

const UpdateDocumentSeriesInput = z.object({
  prefix: z.string().trim().max(60).regex(/^[A-Za-z0-9._/-]*$/, 'Only letters, numbers, ., _, / and - are allowed').nullish(),
  number: z.string().trim().min(1).max(30).regex(/^[0-9]+$/, 'Number must contain digits only').nullish(),
  suffix: z.string().trim().max(60).regex(/^[A-Za-z0-9._/-]*$/, 'Only letters, numbers, ., _, / and - are allowed').nullish(),
}).refine((value) => Object.values(value).some((entry) => entry !== undefined), {
  message: 'At least one series field is required',
}).openapi('UpdateDocumentSeriesInput')

const CreateMachineTypeInput = z.object({
  name: z.string().min(1).openapi({ example: 'CNC' }),
  description: z.string().optional(),
  isActive: z.boolean().optional().default(true),
}).openapi('CreateMachineTypeInput')

const UpdateMachineTypeInput = CreateMachineTypeInput.partial().openapi('UpdateMachineTypeInput')

const CreateUnitInput = z.object({
  code: z.string().trim().min(1).max(30).openapi({ example: 'pcs' }),
  name: z.string().trim().min(1).max(100).openapi({ example: 'Pieces' }),
  symbol: z.string().trim().max(30).nullish().openapi({ example: 'pcs' }),
  category: z.string().trim().min(1).max(50).nullish().openapi({ example: 'Quantity' }),
  sortOrder: z.number().int().nonnegative().nullish().openapi({ example: 0 }),
  isActive: z.boolean().nullish().openapi({ example: true }),
}).openapi('CreateUnitInput')

const UpdateUnitInput = CreateUnitInput.partial().openapi('UpdateUnitInput')

registry.register('CreateMachineTypeInput', CreateMachineTypeInput)
registry.register('CreateUnitInput', CreateUnitInput)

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
  CreateUnitInput, UpdateUnitInput,
  UpdateNameConfigurationInput,
  CreateDocumentSeriesInput, UpdateDocumentSeriesInput,
  UpdateCompanyInput,
  CreateSkillMatrixFieldInput, UpdateSkillMatrixFieldInput,
}