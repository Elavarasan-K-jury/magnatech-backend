const { z } = require('zod')
const { registry } = require('./registry')
const { ApiResponse, ErrorResponse } = require('./common.schema')

const StorageConfig = z.object({
  id: z.string().uuid(),
  provider: z.enum(['local', 's3', 'gcs', 'r2']),
  config: z.record(z.unknown()),
  isActive: z.boolean(),
  createdBy: z.string().uuid(),
  createdAt: z.string().datetime().optional(),
  updatedAt: z.string().datetime().optional(),
}).openapi('StorageConfig')

const CreateStorageConfigInput = z.object({
  provider: z.enum(['local', 's3', 'gcs', 'r2']).openapi({ example: 'local' }),
  config: z.object({
    bucket: z.string().optional().openapi({ example: 'my-bucket' }),
    region: z.string().optional().openapi({ example: 'us-east-1' }),
    endpoint: z.string().optional().openapi({ example: 'https://s3.amazonaws.com' }),
    accessKeyId: z.string().optional().openapi({ example: 'AKIAIOSFODNN7EXAMPLE' }),
    secretAccessKey: z.string().optional().openapi({ example: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY' }),
    uploadDir: z.string().optional().openapi({ example: '/uploads' }),
    publicUrl: z.string().optional().openapi({ example: 'https://cdn.example.com' }),
    projectId: z.string().optional().openapi({ example: 'my-gcp-project' }),
    clientEmail: z.string().optional().openapi({ example: 'sa@project.iam.gserviceaccount.com' }),
    privateKey: z.string().optional().openapi({ example: '-----BEGIN PRIVATE KEY-----\n...' }),
    accountId: z.string().optional().openapi({ example: 'cf123abc' }),
    apiToken: z.string().optional().openapi({ example: 'r2-api-token' }),
  }).openapi('StorageConfigInput'),
  isActive: z.boolean().optional().openapi({ example: true }),
}).openapi('CreateStorageConfigInput')

const TestStorageConfigInput = z.object({
  provider: z.enum(['local', 's3', 'gcs', 'r2']).openapi({ example: 'local' }),
  config: z.object({
    bucket: z.string().optional(),
    region: z.string().optional(),
    endpoint: z.string().optional(),
    accessKeyId: z.string().optional(),
    secretAccessKey: z.string().optional(),
    uploadDir: z.string().optional(),
  }).openapi('TestStorageConfigInput_config'),
}).openapi('TestStorageConfigInput')

const StorageConfigListResponse = z.object({
  success: z.boolean(),
  data: z.array(StorageConfig),
}).openapi('StorageConfigListResponse')

const StorageConfigResponse = z.object({
  success: z.boolean(),
  data: StorageConfig,
  message: z.string().optional(),
}).openapi('StorageConfigResponse')

const SuccessMessageResponse = z.object({
  success: z.boolean(),
  message: z.string(),
}).openapi('SuccessMessageResponse')

registry.registerPath({
  method: 'get',
  path: '/admin/storage-config',
  tags: ['Storage'],
  summary: 'List all storage configurations',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'List of storage configurations',
      content: { 'application/json': { schema: StorageConfigListResponse } },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'post',
  path: '/admin/storage-config',
  tags: ['Storage'],
  summary: 'Create and test a new storage configuration',
  description: 'Creates a storage config after testing connectivity. If isActive=true, deactivates others.',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: { 'application/json': { schema: CreateStorageConfigInput } },
    },
  },
  responses: {
    201: {
      description: 'Storage configuration created',
      content: { 'application/json': { schema: StorageConfigResponse } },
    },
    400: {
      description: 'Validation or connection error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'post',
  path: '/admin/storage-config/test',
  tags: ['Storage'],
  summary: 'Test a storage configuration connection without saving',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: { 'application/json': { schema: TestStorageConfigInput } },
    },
  },
  responses: {
    200: {
      description: 'Connection successful',
      content: { 'application/json': { schema: SuccessMessageResponse } },
    },
    400: {
      description: 'Connection failed',
      content: { 'application/json': { schema: ErrorResponse } },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'patch',
  path: '/admin/storage-config/{id}/toggle',
  tags: ['Storage'],
  summary: 'Activate or deactivate a storage configuration',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
  },
  responses: {
    200: {
      description: 'Configuration toggled',
      content: { 'application/json': { schema: StorageConfigResponse } },
    },
    404: {
      description: 'Configuration not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'delete',
  path: '/admin/storage-config/{id}',
  tags: ['Storage'],
  summary: 'Delete a storage configuration',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
  },
  responses: {
    200: {
      description: 'Configuration deleted',
      content: { 'application/json': { schema: ApiResponse } },
    },
    404: {
      description: 'Configuration not found',
      content: { 'application/json': { schema: ErrorResponse } },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

module.exports = { StorageConfig, CreateStorageConfigInput, TestStorageConfigInput }
