const { z } = require('zod')
const { registry } = require('./registry')
const { ApiResponse, ErrorResponse } = require('./common.schema')

const User = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  employeeCode: z.string().nullable().optional(),
  level: z.string().nullable().optional().openapi({ example: 'L2' }),
  departmentId: z.string().uuid(),
  department: z.object({ id: z.string().uuid(), name: z.string(), slug: z.string() }).nullable().optional(),
  roleId: z.string().uuid(),
  role: z.object({ id: z.string().uuid(), name: z.string(), slug: z.string() }).nullable().optional(),
  isActive: z.boolean().optional(),
  isVerified: z.boolean().optional(),
  mustChangePassword: z.boolean().optional(),
  lastLoginAt: z.string().datetime().nullable().optional(),
  plants: z.array(z.object({
    id: z.string().uuid(), name: z.string(), code: z.string(), city: z.string().nullable().optional(),
    state: z.string().nullable().optional(), country: z.string().nullable().optional(), isActive: z.boolean().optional(),
  })).optional(),
  primaryPlantId: z.string().uuid().nullable().optional(),
  plantAssignments: z.array(z.unknown()).optional(),
  scheduledPlantAssignments: z.array(z.unknown()).optional(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
}).openapi('User')

const PermissionActionInput = z.object({
  permissionId: z.string().uuid(),
  canCreate: z.boolean().optional().default(false),
  canView: z.boolean().optional().default(false),
  canEdit: z.boolean().optional().default(false),
  canDelete: z.boolean().optional().default(false),
})

const CreateUserInput = z.object({
  email: z.string().email().openapi({ example: 'newuser@aerospace.com' }),
  password: z.string().min(8).max(128).optional().openapi({ example: '********' }),
  firstName: z.string().min(1).max(100).openapi({ example: 'John' }),
  lastName: z.string().min(1).max(100).openapi({ example: 'Doe' }),
  employeeCode: z.string().max(50).optional().openapi({ example: 'EMP-002' }),
  level: z.string().max(100).nullish().openapi({ example: 'L2' }),
  departmentId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  roleId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440001' }),
  permissionIds: z.array(z.string().uuid()).optional().openapi({ example: ['550e8400-e29b-41d4-a716-446655440010'] }),
  permissionActions: z.array(PermissionActionInput).optional(),
  plantIds: z.array(z.string().uuid()).optional(),
  primaryPlantId: z.string().uuid().nullable().optional(),
  whatsappSupportVisible: z.boolean().nullish().openapi({ example: false, description: 'Show the WhatsApp support floating button for this user' }),
}).openapi('CreateUserInput')

const UpdateUserInput = z.object({
  email: z.string().email().optional().openapi({ example: 'updated@aerospace.com' }),
  firstName: z.string().min(1).max(100).optional().openapi({ example: 'John' }),
  lastName: z.string().min(1).max(100).optional().openapi({ example: 'Smith' }),
  employeeCode: z.string().max(50).optional().openapi({ example: 'EMP-002' }),
  level: z.string().max(100).nullish().openapi({ example: 'L2' }),
  departmentId: z.string().uuid().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440001' }),
  roleId: z.string().uuid().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440002' }),
  dateOfBirth: z.string().optional().openapi({ example: '1990-05-15' }),
  avatarUrl: z.string().max(500).optional().openapi({ example: 'https://storage.example.com/avatars/user.jpg' }),
  aboutMe: z.string().max(1000).optional().openapi({ example: 'Software engineer passionate about aerospace.' }),
  whatsappSupportVisible: z.boolean().nullish().openapi({ example: false, description: 'Show the WhatsApp support floating button for this user' }),
}).openapi('UpdateUserInput')

const UserListResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.array(User),
  meta: z.object({ total: z.number(), page: z.number(), limit: z.number() }),
}).openapi('UserListResponse')

const RoleIdInput = z.object({
  roleId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440001' }),
}).openapi('RoleIdInput')

const DepartmentIdInput = z.object({
  departmentId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
}).openapi('DepartmentIdInput')

registry.registerPath({
  method: 'get',
  path: '/users',
  tags: ['Users'],
  summary: 'List all users (paginated, filterable)',
  security: [{ bearerAuth: [] }],
  request: {
    query: z.object({
      page: z.string().optional(),
      limit: z.string().optional(),
      isActive: z.string().optional(),
      departmentId: z.string().uuid().optional(),
      roleId: z.string().uuid().optional(),
      search: z.string().optional(),
    }),
  },
  responses: {
    200: {
      description: 'Paginated list of users',
      content: { 'application/json': { schema: UserListResponse } },
    },
  },
})

registry.registerPath({
  method: 'post',
  path: '/users',
  tags: ['Users'],
  summary: 'Create a new user',
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: CreateUserInput } } },
  },
  responses: {
    201: {
      description: 'User created',
      content: { 'application/json': { schema: User } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'get',
  path: '/users/{id}',
  tags: ['Users'],
  summary: 'Get user by ID',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'User details',
      content: { 'application/json': { schema: User } },
    },
    404: {
      description: 'User not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'put',
  path: '/users/{id}',
  tags: ['Users'],
  summary: 'Update a user',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: { content: { 'application/json': { schema: UpdateUserInput } } },
  },
  responses: {
    200: {
      description: 'User updated',
      content: { 'application/json': { schema: User } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'delete',
  path: '/users/{id}',
  tags: ['Users'],
  summary: 'Delete a user (soft)',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'User deleted',
      content: { 'application/json': { schema: ApiResponse } },
    },
    404: {
      description: 'User not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'patch',
  path: '/users/{id}/status',
  tags: ['Users'],
  summary: 'Toggle user active/inactive status',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'User status toggled',
      content: { 'application/json': { schema: User } },
    },
    404: {
      description: 'User not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'patch',
  path: '/users/{id}/role',
  tags: ['Users'],
  summary: 'Change user role',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: { content: { 'application/json': { schema: RoleIdInput } } },
  },
  responses: {
    200: {
      description: 'User role updated',
      content: { 'application/json': { schema: User } },
    },
    404: {
      description: 'User or role not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'patch',
  path: '/users/{id}/department',
  tags: ['Users'],
  summary: 'Change user department',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: { content: { 'application/json': { schema: DepartmentIdInput } } },
  },
  responses: {
    200: {
      description: 'User department updated',
      content: { 'application/json': { schema: User } },
    },
    404: {
      description: 'User or department not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'get',
  path: '/users/{id}/permissions',
  tags: ['Users'],
  summary: 'Get user effective permissions (from role)',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: {
      description: 'List of permission slugs',
      content: { 'application/json': { schema: z.array(z.object({
        id: z.string().uuid(),
        name: z.string(),
        slug: z.string(),
        module: z.string(),
      })) } },
    },
    404: {
      description: 'User not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

const ResetPasswordInput = z.object({
  password: z.string().min(8).max(128).optional().openapi({ example: 'NewPass@123' }),
}).openapi('ResetPasswordInput')

module.exports = { User, CreateUserInput, UpdateUserInput, RoleIdInput, DepartmentIdInput, ResetPasswordInput }
