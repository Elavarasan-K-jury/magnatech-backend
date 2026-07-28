const { z } = require('zod')
const { registry } = require('./registry')
const { ApiResponse, ErrorResponse } = require('./common.schema')

const Role = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable().optional(),
  departmentId: z.string().uuid(),
  isActive: z.boolean().optional(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
}).openapi('Role')

const CreateRoleInput = z.object({
  name: z.string().min(1).max(100).openapi({ example: 'Software Engineer' }),
  slug: z.string().min(1).max(100).openapi({ example: 'software-engineer' }),
  description: z.string().max(500).nullable().optional().openapi({ example: 'Software engineering role' }),
  departmentId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  permissionIds: z.array(z.string().uuid()).optional().openapi({ example: ['550e8400-e29b-41d4-a716-446655440010'] }),
}).openapi('CreateRoleInput')

const UpdateRoleInput = z.object({
  name: z.string().min(1).max(100).optional().openapi({ example: 'Senior Engineer' }),
  description: z.string().max(500).nullable().optional().openapi({ example: 'Updated description' }),
  departmentId: z.string().uuid().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440001' }),
  permissionIds: z.array(z.string().uuid()).min(1).optional().openapi({ example: ['550e8400-e29b-41d4-a716-446655440010', '550e8400-e29b-41d4-a716-446655440011'] }),
  isActive: z.boolean().optional(),
}).openapi('UpdateRoleInput')

registry.registerPath({
  method: 'get',
  path: '/roles',
  tags: ['Roles'],
  summary: 'List all roles with permissions',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'List of roles',
      content: { 'application/json': { schema: z.array(Role) } },
    },
  },
})

registry.registerPath({
  method: 'post',
  path: '/roles',
  tags: ['Roles'],
  summary: 'Create a new role',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: { 'application/json': { schema: CreateRoleInput } },
    },
  },
  responses: {
    201: {
      description: 'Role created',
      content: { 'application/json': { schema: Role } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'get',
  path: '/roles/{id}',
  tags: ['Roles'],
  summary: 'Get role by ID',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
  },
  responses: {
    200: {
      description: 'Role details',
      content: { 'application/json': { schema: Role } },
    },
    404: {
      description: 'Role not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'put',
  path: '/roles/{id}',
  tags: ['Roles'],
  summary: 'Update a role',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: {
      content: { 'application/json': { schema: UpdateRoleInput } },
    },
  },
  responses: {
    200: {
      description: 'Role updated',
      content: { 'application/json': { schema: Role } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'delete',
  path: '/roles/{id}',
  tags: ['Roles'],
  summary: 'Delete a role',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
  },
  responses: {
    200: {
      description: 'Role deleted',
      content: { 'application/json': { schema: ApiResponse } },
    },
    404: {
      description: 'Role not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'patch',
  path: '/roles/{id}/status',
  tags: ['Roles'],
  summary: 'Toggle role active/inactive status',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'Role status toggled',
      content: { 'application/json': { schema: Role } },
    },
    404: {
      description: 'Role not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

module.exports = { Role, CreateRoleInput, UpdateRoleInput }
