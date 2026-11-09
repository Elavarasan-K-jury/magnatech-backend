const { z } = require('zod')
const { registry } = require('./registry')
const { ErrorResponse } = require('./common.schema')

const UserProfile = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
}).openapi('UserProfile')

const LoginInput = z.object({
  email: z.string().email().openapi({ example: 'user@aerospace.com' }),
  password: z.string().openapi({ example: '********' }),
}).openapi('LoginInput')

const TokenPair = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
}).openapi('TokenPair')

const LoginResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.object({
    accessToken: z.string(),
    refreshToken: z.string(),
    user: UserProfile,
  }),
}).openapi('LoginResponse')

const RegisterInput = z.object({
  email: z.string().email().openapi({ example: 'newuser@aerospace.com' }),
  password: z.string().min(8).max(128).openapi({ example: '********' }),
  firstName: z.string().min(1).max(100).openapi({ example: 'Jane' }),
  lastName: z.string().min(1).max(100).openapi({ example: 'Doe' }),
  employeeCode: z.string().max(50).optional().openapi({ example: 'EMP-001' }),
  departmentId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  roleId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440001' }),
}).openapi('RegisterInput')

const UserData = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  firstName: z.string(),
  lastName: z.string(),
  employeeCode: z.string().optional(),
  departmentId: z.string().uuid(),
  roleId: z.string().uuid(),
}).openapi('UserData')

const RegisterResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.object({
    user: UserData,
    accessToken: z.string(),
    refreshToken: z.string(),
  }),
}).openapi('RegisterResponse')

registry.registerPath({
  method: 'post',
  path: '/auth/login',
  tags: ['Auth'],
  summary: 'Login with email and password',
  request: {
    body: {
      content: { 'application/json': { schema: LoginInput } },
    },
  },
  responses: {
    200: {
      description: 'Login successful, returns JWT token',
      content: { 'application/json': { schema: LoginResponse } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
    401: {
      description: 'Invalid credentials',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'post',
  path: '/auth/register',
  tags: ['Auth'],
  summary: 'Register a new user',
  request: {
    body: {
      content: { 'application/json': { schema: RegisterInput } },
    },
  },
  responses: {
    201: {
      description: 'User registered successfully',
      content: { 'application/json': { schema: RegisterResponse } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

const OtpSendInput = z.object({
  email: z.string().email().openapi({ example: 'sanjay.m@jurysoft.com' }),
}).openapi('OtpSendInput')

const OtpVerifyInput = z.object({
  email: z.string().email().openapi({ example: 'sanjay.m@jurysoft.com' }),
  otp: z.string().length(6).openapi({ example: '282828' }),
}).openapi('OtpVerifyInput')

const OtpResponse = z.object({
  success: z.boolean(),
  message: z.string(),
}).openapi('OtpResponse')

registry.registerPath({
  method: 'post',
  path: '/auth/otp-send',
  tags: ['Auth'],
  summary: 'Send OTP to email (static for now)',
  request: {
    body: { content: { 'application/json': { schema: OtpSendInput } } },
  },
  responses: {
    200: {
      description: 'OTP sent successfully',
      content: { 'application/json': { schema: OtpResponse } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

registry.registerPath({
  method: 'post',
  path: '/auth/otp-login',
  tags: ['Auth'],
  summary: 'Verify OTP and login (static OTP: 282828)',
  request: {
    body: { content: { 'application/json': { schema: OtpVerifyInput } } },
  },
  responses: {
    200: {
      description: 'OTP verified, returns JWT token',
      content: { 'application/json': { schema: LoginResponse } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
    401: {
      description: 'Invalid OTP',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

const RefreshTokenInput = z.object({
  refreshToken: z.string().openapi({ example: 'eyJhbGciOiJIUzI1NiIs...' }),
}).openapi('RefreshTokenInput')

const RefreshTokenResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.object({
    accessToken: z.string(),
  }),
}).openapi('RefreshTokenResponse')

registry.registerPath({
  method: 'post',
  path: '/auth/refresh-token',
  tags: ['Auth'],
  summary: 'Refresh access token using refresh token',
  request: {
    body: { content: { 'application/json': { schema: RefreshTokenInput } } },
  },
  responses: {
    200: {
      description: 'Access token refreshed',
      content: { 'application/json': { schema: RefreshTokenResponse } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
    401: {
      description: 'Invalid or expired refresh token',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

const UpdateProfileInput = z.object({
  firstName: z.string().min(1).max(100).optional().openapi({ example: 'John' }),
  lastName: z.string().min(1).max(100).optional().openapi({ example: 'Smith' }),
  employeeCode: z.string().max(50).optional().openapi({ example: 'EMP-001' }),
  dateOfBirth: z.string().optional().openapi({ example: '1990-05-15' }),
  avatarUrl: z.string().max(500).optional().openapi({ example: 'https://storage.example.com/avatars/user.jpg' }),
  aboutMe: z.string().max(1000).optional().openapi({ example: 'Software engineer passionate about aerospace.' }),
}).openapi('UpdateProfileInput')

const ProfileResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  data: UserData,
}).openapi('ProfileResponse')

registry.registerPath({
  method: 'put',
  path: '/auth/me',
  tags: ['Auth'],
  summary: 'Update own profile',
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: UpdateProfileInput } } },
  },
  responses: {
    200: {
      description: 'Profile updated successfully',
      content: { 'application/json': { schema: ProfileResponse } },
    },
    400: {
      description: 'Validation error',
      content: { 'application/json': { schema: ErrorResponse } },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

const MeResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  data: UserData,
}).openapi('MeResponse')

registry.registerPath({
  method: 'get',
  path: '/auth/me',
  tags: ['Auth'],
  summary: 'Get current user profile',
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: 'Current user profile',
      content: { 'application/json': { schema: MeResponse } },
    },
    401: {
      description: 'Unauthorized',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

const SimpleResponse = z.object({
  success: z.boolean(),
  message: z.string(),
  data: z.any().optional(),
}).openapi('SimpleResponse')

const ChangePasswordInput = z.object({
  changeToken: z.string().min(20).max(500).openapi({ example: 'one-time-opaque-token' }),
  newPassword: z.string().min(8).max(128).openapi({ example: 'NewPass@123' }),
}).openapi('ChangePasswordInput')

registry.registerPath({
  method: 'post',
  path: '/auth/change-password',
  tags: ['Auth'],
  summary: 'Complete a forced password change using the one-time login token',
  request: {
    body: {
      content: { 'application/json': { schema: ChangePasswordInput } },
    },
  },
  responses: {
    200: {
      description: 'Password changed; sign in again with the new password',
      content: { 'application/json': { schema: SimpleResponse } },
    },
    401: {
      description: 'Change token expired or invalid',
      content: { 'application/json': { schema: ErrorResponse } },
    },
  },
})

module.exports = { UserProfile, LoginInput, LoginResponse, RegisterInput, RegisterResponse, OtpSendInput, OtpVerifyInput, RefreshTokenInput, UpdateProfileInput, ChangePasswordInput }
