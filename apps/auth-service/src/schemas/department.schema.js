const { z } = require('zod')
const { registry } = require('./registry')
const { ApiResponse, ErrorResponse } = require('./common.schema')

const Department = z.object({
  id: z.string().uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
}).openapi('Department')

const CreateDepartmentInput = z.object({
  name: z.string().min(1).max(100).openapi({ example: 'Engineering' }),
  slug: z.string().min(1).max(100).openapi({ example: 'engineering' }),
  description: z.string().max(500).nullable().optional().openapi({ example: 'Engineering department' }),
}).openapi('CreateDepartmentInput')

const UpdateDepartmentInput = z.object({
  name: z.string().min(1).max(100).optional().openapi({ example: 'Engineering' }),
  description: z.string().max(500).nullable().optional().openapi({ example: 'Updated description' }),
  isActive: z.boolean().optional(),
}).openapi('UpdateDepartmentInput')

registry.registerPath({
  method: 'get',
  path: '/departments',
  tags: ['Departments'],
  summary: 'List all departments',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'List of departments',
      content: { 'application/json': { schema: z.array(Department) } },
    },
  },
})

registry.registerPath({
  method: 'post',
  path: '/departments',
  tags: ['Departments'],
  summary: 'Create a new department',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: { 'application/json': { schema: CreateDepartmentInput } },
    },
  },
  responses: {
    201: {
      description: 'Department created',
      content: { 'application/json': { schema: Department } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'get',
  path: '/departments/{id}',
  tags: ['Departments'],
  summary: 'Get department by ID',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
  },
  responses: {
    200: {
      description: 'Department details',
      content: { 'application/json': { schema: Department } },
    },
    404: {
      description: 'Department not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'put',
  path: '/departments/{id}',
  tags: ['Departments'],
  summary: 'Update a department',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: {
      content: { 'application/json': { schema: UpdateDepartmentInput } },
    },
  },
  responses: {
    200: {
      description: 'Department updated',
      content: { 'application/json': { schema: Department } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'delete',
  path: '/departments/{id}',
  tags: ['Departments'],
  summary: 'Delete a department',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
  },
  responses: {
    200: {
      description: 'Department deleted',
      content: { 'application/json': { schema: ApiResponse } },
    },
    404: {
      description: 'Department not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'patch',
  path: '/departments/{id}/status',
  tags: ['Departments'],
  summary: 'Toggle department active/inactive status',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'Department status toggled',
      content: { 'application/json': { schema: Department } },
    },
    404: {
      description: 'Department not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

module.exports = { Department, CreateDepartmentInput, UpdateDepartmentInput }
