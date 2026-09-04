const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── TRAINING CATEGORY ─────────── */

const CreateTrainingCategoryInput = z.object({
  name: z.string().min(1).openapi({ example: 'Safety Training' }),
  description: z.string().optional().openapi({ example: 'Workplace safety and compliance' }),
  color: z.string().optional().openapi({ example: '#3B82F6' }),
  sortOrder: z.number().int().nonnegative().optional().openapi({ example: 0 }),
  isActive: z.boolean().optional().openapi({ example: true }),
}).openapi('CreateTrainingCategoryInput')

const UpdateTrainingCategoryInput = CreateTrainingCategoryInput.partial().openapi('UpdateTrainingCategoryInput')

/* ─────────── TRAINING ITEM ─────────── */

const CreateTrainingItemInput = z.object({
  name: z.string().min(1).openapi({ example: 'CNC Machine Safety Protocol' }),
  description: z.string().optional().openapi({ example: 'Safety procedures for CNC machine operation' }),
  categoryId: z.string().uuid().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  durationMinutes: z.number().int().positive().optional().openapi({ example: 45 }),
  documentUrl: z.string().url().optional().openapi({ example: 'https://docs.example.com/safety-cnc.pdf' }),
  documentName: z.string().optional().openapi({ example: 'CNC Safety Manual v2.1' }),
  videoUrl: z.string().url().optional().openapi({ example: 'https://youtube.com/watch?v=abc123' }),
  videoTitle: z.string().optional().openapi({ example: 'CNC Safety Training Video' }),
  thumbnailUrl: z.string().url().optional().openapi({ example: 'https://cdn.example.com/thumb.jpg' }),
  tags: z.array(z.string()).optional().openapi({ example: ['safety', 'cnc', 'mandatory'] }),
  status: z.enum(['draft', 'active', 'archived']).optional().openapi({ example: 'active' }),
}).openapi('CreateTrainingItemInput')

const UpdateTrainingItemInput = CreateTrainingItemInput.partial().openapi('UpdateTrainingItemInput')

/* ─────────── TRAINING PLAN ─────────── */

const CreateTrainingPlanInput = z.object({
  name: z.string().min(1).openapi({ example: 'New Employee Onboarding' }),
  description: z.string().optional().openapi({ example: 'Mandatory training for all new employees' }),
  categoryId: z.string().uuid().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  targetAudience: z.string().optional().openapi({ example: 'New Hires' }),
  validityDays: z.number().int().positive().optional().openapi({ example: 365 }),
  status: z.enum(['draft', 'active', 'archived']).optional().openapi({ example: 'active' }),
  items: z.array(z.object({
    trainingItemId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
    sortOrder: z.number().int().nonnegative().optional().openapi({ example: 0 }),
    isRequired: z.boolean().optional().openapi({ example: true }),
  })).optional().openapi({ example: [] }),
}).openapi('CreateTrainingPlanInput')

const UpdateTrainingPlanInput = z.object({
  name: z.string().min(1).optional().openapi({ example: 'New Employee Onboarding v2' }),
  description: z.string().optional().openapi({ example: 'Updated mandatory training' }),
  categoryId: z.string().uuid().optional(),
  targetAudience: z.string().optional(),
  validityDays: z.number().int().positive().optional(),
  status: z.enum(['draft', 'active', 'archived']).optional(),
  items: z.array(z.object({
    trainingItemId: z.string().uuid(),
    sortOrder: z.number().int().nonnegative().optional(),
    isRequired: z.boolean().optional(),
  })).optional(),
}).openapi('UpdateTrainingPlanInput')

/* ─────────── TRAINING ASSIGNMENT ─────────── */

const CreateTrainingAssignmentInput = z.object({
  trainingPlanId: z.string().uuid().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  trainingItemId: z.string().uuid().optional().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  userId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  userName: z.string().optional().openapi({ example: 'John Doe' }),
  dueDate: z.string().optional().openapi({ example: '2026-09-30' }),
}).openapi('CreateTrainingAssignmentInput')

const UpdateTrainingAssignmentInput = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'overdue', 'cancelled']).optional(),
  progressPercent: z.number().int().min(0).max(100).optional(),
  score: z.number().int().min(0).max(100).optional(),
  notes: z.string().optional(),
  completedByTrainer: z.boolean().optional(),
  trainerName: z.string().optional(),
}).openapi('UpdateTrainingAssignmentInput')

/* ─────────── TRAINING RECORD ─────────── */

const UpdateTrainingRecordInput = z.object({
  status: z.enum(['not_started', 'in_progress', 'completed', 'failed']).optional(),
  score: z.number().int().min(0).max(100).optional(),
  timeSpentMinutes: z.number().int().nonnegative().optional(),
  notes: z.string().optional(),
  documentViewed: z.boolean().optional(),
  videoWatched: z.boolean().optional(),
  videoWatchPercent: z.number().int().min(0).max(100).optional(),
}).openapi('UpdateTrainingRecordInput')

/* ─────────── EXTERNAL TRAINING ─────────── */

const ExternalTrainingAttendeeSchema = z.object({
  userId: z.string().uuid().optional().nullable(),
  employeeCode: z.string().optional().nullable(),
  name: z.string().min(1),
  department: z.string().optional().nullable(),
  designation: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  score: z.number().nonnegative().optional().nullable(),
  result: z.enum(['pass', 'fail', 'absent']).optional().nullable(),
}).openapi('ExternalTrainingAttendeeInput')

const ExternalTrainingFacultySchema = z.object({
  userId: z.string().uuid().optional().nullable(),
  employeeCode: z.string().optional().nullable(),
  name: z.string().min(1),
  organization: z.string().optional().nullable(),
  designation: z.string().optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal('')),
  contact: z.string().optional().nullable(),
}).openapi('ExternalTrainingFacultyInput')

const CreateExternalTrainingInput = z.object({
  topic: z.string().min(1).openapi({ example: 'AS9100D Lead Auditor Certification' }),
  trainingDate: z.string().openapi({ example: '2026-08-15' }),
  durationHours: z.number().positive().optional().nullable().openapi({ example: 24 }),
  faculties: z.array(ExternalTrainingFacultySchema).optional(),
  attendees: z.array(ExternalTrainingAttendeeSchema).optional(),
  evaluationMethod: z.string().optional().nullable().openapi({ example: 'Written exam + practical assessment' }),
  scoringEthos: z.string().optional().nullable().openapi({ example: '70% written, 30% practical; pass mark 70%' }),
  score: z.number().min(0).max(100).optional().nullable(),
  passingScore: z.number().min(0).max(100).optional().nullable(),
  effectiveness: z.enum(['excellent', 'good', 'average', 'poor']).optional().nullable(),
  evaluatedBy: z.string().optional().nullable(),
  remarks: z.string().optional().nullable(),
  certificateIssuedBy: z.string().optional().nullable().openapi({ example: 'TÜV SÜD South Asia' }),
  certificateUrl: z.string().url().optional().nullable(),
  certificateFileName: z.string().optional().nullable(),
  status: z.enum(['scheduled', 'completed', 'cancelled']).optional(),
}).openapi('CreateExternalTrainingInput')

const UpdateExternalTrainingInput = CreateExternalTrainingInput.partial().openapi('UpdateExternalTrainingInput')

module.exports = {
  CreateTrainingCategoryInput, UpdateTrainingCategoryInput,
  CreateTrainingItemInput, UpdateTrainingItemInput,
  CreateTrainingPlanInput, UpdateTrainingPlanInput,
  CreateTrainingAssignmentInput, UpdateTrainingAssignmentInput,
  UpdateTrainingRecordInput,
  CreateExternalTrainingInput, UpdateExternalTrainingInput,
}
