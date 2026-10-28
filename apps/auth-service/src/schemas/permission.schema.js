const { z } = require('zod')
const { registry } = require('./registry')
const { ApiResponse, ErrorResponse } = require('./common.schema')

const Permission = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  module: z.string(),
  feature: z.string().nullable().optional(),
  scope: z.string().optional(),
  parentId: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
}).openapi('Permission')

const CreatePermissionInput = z.object({
  name: z.string().min(1).max(100).openapi({ example: 'Create Part' }),
  slug: z.string().min(1).max(100).openapi({ example: 'part:create' }),
  description: z.string().max(500).nullable().optional().openapi({ example: 'Can create parts' }),
  module: z.string().min(1).max(100).openapi({ example: 'parts' }),
  feature: z.string().min(1).max(100).nullable().optional().openapi({ example: 'Customer Detail' }),
  headline: z.string().min(1).max(100).nullable().optional().openapi({ example: 'Sales / Marketing' }),
}).openapi('CreatePermissionInput')

const UpdatePermissionInput = z.object({
  name: z.string().min(1).max(100).optional().openapi({ example: 'Create Part' }),
  description: z.string().max(500).nullable().optional().openapi({ example: 'Updated description' }),
  module: z.string().min(1).max(100).optional().openapi({ example: 'parts' }),
}).openapi('UpdatePermissionInput')

registry.registerPath({
  method: 'get',
  path: '/permissions',
  tags: ['Permissions'],
  summary: 'List all permissions',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'List of permissions',
      content: { 'application/json': { schema: z.array(Permission) } },
    },
  },
})

registry.registerPath({
  method: 'post',
  path: '/permissions',
  tags: ['Permissions'],
  summary: 'Create a new permission',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: { 'application/json': { schema: CreatePermissionInput } },
    },
  },
  responses: {
    201: {
      description: 'Permission created',
      content: { 'application/json': { schema: Permission } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'get',
  path: '/permissions/{id}',
  tags: ['Permissions'],
  summary: 'Get permission by ID',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
  },
  responses: {
    200: {
      description: 'Permission details',
      content: { 'application/json': { schema: Permission } },
    },
    404: {
      description: 'Permission not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'put',
  path: '/permissions/{id}',
  tags: ['Permissions'],
  summary: 'Update a permission',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: {
      content: { 'application/json': { schema: UpdatePermissionInput } },
    },
  },
  responses: {
    200: {
      description: 'Permission updated',
      content: { 'application/json': { schema: Permission } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'delete',
  path: '/permissions/{id}',
  tags: ['Permissions'],
  summary: 'Delete a permission',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
  },
  responses: {
    200: {
      description: 'Permission deleted',
      content: { 'application/json': { schema: ApiResponse } },
    },
    404: {
      description: 'Permission not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'patch',
  path: '/permissions/{id}/status',
  tags: ['Permissions'],
  summary: 'Toggle permission active/inactive status',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'Permission status toggled',
      content: { 'application/json': { schema: Permission } },
    },
    404: {
      description: 'Permission not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

const CreateModuleSetInput = z.object({
  module: z.string().min(1).max(100).openapi({ example: 'User Control' }),
  headline: z.string().min(1).max(100).nullable().optional().openapi({ example: 'Administration' }),
  actions: z.array(z.enum(['VIEW', 'CREATE', 'EDIT', 'DELETE'])).min(1).openapi({ example: ['VIEW', 'CREATE'] }),
  description: z.string().max(500).nullable().optional().openapi({ example: 'User Control module permissions' }),
}).openapi('CreateModuleSetInput')

module.exports = { Permission, CreatePermissionInput, UpdatePermissionInput, CreateModuleSetInput }
