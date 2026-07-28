const { z } = require('zod')
const { registry } = require('./registry')

const FileResponse = z.object({
  id: z.string().uuid(),
  originalName: z.string(),
  key: z.string(),
  mimetype: z.string(),
  size: z.number(),
  provider: z.string(),
  url: z.string(),
  createdAt: z.string(),
}).openapi('FileResponse')

const FileListResponse = z.array(FileResponse).openapi('FileListResponse')

registry.registerPath({
  method: 'post',
  path: '/files/upload',
  tags: ['Files'],
  summary: 'Upload a file',
  security: [{ bearerAuth: [] }],
  requestBody: {
    required: true,
    content: { 'multipart/form-data': { schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } } },
  },
  responses: {
    201: { description: 'File uploaded', content: { 'application/json': { schema: FileResponse } } },
  },
})

registry.registerPath({
  method: 'get',
  path: '/files',
  tags: ['Files'],
  summary: 'List files',
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'List of files', content: { 'application/json': { schema: FileListResponse } } },
  },
})

registry.registerPath({
  method: 'get',
  path: '/files/{id}',
  tags: ['Files'],
  summary: 'Get file by ID',
  security: [{ bearerAuth: [] }],
  parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
  responses: {
    200: { description: 'File details', content: { 'application/json': { schema: FileResponse } } },
    404: { description: 'File not found' },
  },
})

registry.registerPath({
  method: 'delete',
  path: '/files/{id}',
  tags: ['Files'],
  summary: 'Delete a file',
  security: [{ bearerAuth: [] }],
  parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }],
  responses: {
    200: { description: 'File deleted' },
    404: { description: 'File not found' },
  },
})

module.exports = { FileResponse, FileListResponse }
