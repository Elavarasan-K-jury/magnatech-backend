const { z } = require('zod')
const { extendZodWithOpenApi } = require('@asteasolutions/zod-to-openapi')
const { registry } = require('./registry')

extendZodWithOpenApi(z)

/* ─────────── TRAINING CATEGORY ─────────── */

const CreateTrainingCategoryInput = z.object({
  name: z.string().min(1).openapi({ example: 'Safety Training' }),
  description: z.string().nullish().openapi({ example: 'Workplace safety and compliance' }),
  color: z.string().nullish().openapi({ example: '#3B82F6' }),
  sortOrder: z.number().int().nonnegative().nullish().openapi({ example: 0 }),
  isActive: z.boolean().nullish().openapi({ example: true }),
}).openapi('CreateTrainingCategoryInput')

const UpdateTrainingCategoryInput = CreateTrainingCategoryInput.partial().openapi('UpdateTrainingCategoryInput')

/* ─────────── TRAINING ITEM ─────────── */

const CreateTrainingItemInput = z.object({
  name: z.string().min(1).openapi({ example: 'CNC Machine Safety Protocol' }),
  description: z.string().nullish().openapi({ example: 'Safety procedures for CNC machine operation' }),
  categoryId: z.string().uuid().nullish().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  durationMinutes: z.number().int().positive().nullish().openapi({ example: 45 }),
  documentUrl: z.string().url().nullish().openapi({ example: 'https://docs.example.com/safety-cnc.pdf' }),
  documentName: z.string().nullish().openapi({ example: 'CNC Safety Manual v2.1' }),
  videoUrl: z.string().url().nullish().openapi({ example: 'https://youtube.com/watch?v=abc123' }),
  videoTitle: z.string().nullish().openapi({ example: 'CNC Safety Training Video' }),
  thumbnailUrl: z.string().url().nullish().openapi({ example: 'https://cdn.example.com/thumb.jpg' }),
  tags: z.array(z.string()).nullish().openapi({ example: ['safety', 'cnc', 'mandatory'] }),
  status: z.enum(['draft', 'active', 'archived']).nullish().openapi({ example: 'active' }),
}).openapi('CreateTrainingItemInput')

const UpdateTrainingItemInput = CreateTrainingItemInput.partial().openapi('UpdateTrainingItemInput')

/* ─────────── TRAINING PLAN ─────────── */

const CreateTrainingPlanInput = z.object({
  name: z.string().min(1).openapi({ example: 'New Employee Onboarding' }),
  description: z.string().nullish().openapi({ example: 'Mandatory training for all new employees' }),
  categoryId: z.string().uuid().nullish().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  targetAudience: z.string().nullish().openapi({ example: 'New Hires' }),
  validityDays: z.number().int().positive().nullish().openapi({ example: 365 }),
  status: z.enum(['draft', 'active', 'archived']).nullish().openapi({ example: 'active' }),
  items: z.array(z.object({
    trainingItemId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
    sortOrder: z.number().int().nonnegative().nullish().openapi({ example: 0 }),
    isRequired: z.boolean().nullish().openapi({ example: true }),
  })).nullish().openapi({ example: [] }),
}).openapi('CreateTrainingPlanInput')

const UpdateTrainingPlanInput = z.object({
  name: z.string().min(1).nullish().openapi({ example: 'New Employee Onboarding v2' }),
  description: z.string().nullish().openapi({ example: 'Updated mandatory training' }),
  categoryId: z.string().uuid().nullish(),
  targetAudience: z.string().nullish(),
  validityDays: z.number().int().positive().nullish(),
  status: z.enum(['draft', 'active', 'archived']).nullish(),
  items: z.array(z.object({
    trainingItemId: z.string().uuid(),
    sortOrder: z.number().int().nonnegative().nullish(),
    isRequired: z.boolean().nullish(),
  })).nullish(),
}).openapi('UpdateTrainingPlanInput')

/* ─────────── TRAINING ASSIGNMENT ─────────── */

const CreateTrainingAssignmentInput = z.object({
  trainingPlanId: z.string().uuid().nullish().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  trainingItemId: z.string().uuid().nullish().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  userId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  userName: z.string().nullish().openapi({ example: 'John Doe' }),
  dueDate: z.string().nullish().openapi({ example: '2026-09-30' }),
}).openapi('CreateTrainingAssignmentInput')

const UpdateTrainingAssignmentInput = z.object({
  status: z.enum(['pending', 'in_progress', 'completed', 'overdue', 'cancelled']).nullish(),
  progressPercent: z.number().int().min(0).max(100).nullish(),
  score: z.number().int().min(0).max(100).nullish(),
  notes: z.string().nullish(),
  completedByTrainer: z.boolean().nullish(),
  trainerName: z.string().nullish(),
}).openapi('UpdateTrainingAssignmentInput')

/* ─────────── TRAINING RECORD ─────────── */

const UpdateTrainingRecordInput = z.object({
  status: z.enum(['not_started', 'in_progress', 'completed', 'failed']).nullish(),
  score: z.number().int().min(0).max(100).nullish(),
  timeSpentMinutes: z.number().int().nonnegative().nullish(),
  notes: z.string().nullish(),
  documentViewed: z.boolean().nullish(),
  videoWatched: z.boolean().nullish(),
  videoWatchPercent: z.number().int().min(0).max(100).nullish(),
}).openapi('UpdateTrainingRecordInput')

/* ─────────── EXTERNAL TRAINING ─────────── */

const ExternalTrainingAttendeeSchema = z.object({
  userId: z.string().uuid().nullish().nullable(),
  employeeCode: z.string().nullish().nullable(),
  name: z.string().min(1),
  department: z.string().nullish().nullable(),
  designation: z.string().nullish().nullable(),
  email: z.string().email().nullish().nullable().or(z.literal('')),
  score: z.number().nonnegative().nullish().nullable(),
  result: z.enum(['pass', 'fail', 'absent']).nullish().nullable(),
}).openapi('ExternalTrainingAttendeeInput')

const ExternalTrainingFacultySchema = z.object({
  userId: z.string().uuid().nullish().nullable(),
  employeeCode: z.string().nullish().nullable(),
  name: z.string().min(1),
  organization: z.string().nullish().nullable(),
  designation: z.string().nullish().nullable(),
  email: z.string().email().nullish().nullable().or(z.literal('')),
  contact: z.string().nullish().nullable(),
}).openapi('ExternalTrainingFacultyInput')

const CreateExternalTrainingInput = z.object({
  topic: z.string().min(1).openapi({ example: 'AS9100D Lead Auditor Certification' }),
  trainingDate: z.string().openapi({ example: '2026-08-15' }),
  durationHours: z.number().positive().nullish().nullable().openapi({ example: 24 }),
  faculties: z.array(ExternalTrainingFacultySchema).nullish(),
  attendees: z.array(ExternalTrainingAttendeeSchema).nullish(),
  evaluationMethod: z.string().nullish().nullable().openapi({ example: 'Written exam + practical assessment' }),
  scoringEthos: z.string().nullish().nullable().openapi({ example: '70% written, 30% practical; pass mark 70%' }),
  score: z.number().min(0).max(100).nullish().nullable(),
  passingScore: z.number().min(0).max(100).nullish().nullable(),
  effectiveness: z.enum(['excellent', 'good', 'average', 'poor']).nullish().nullable(),
  evaluatedBy: z.string().nullish().nullable(),
  remarks: z.string().nullish().nullable(),
  certificateIssuedBy: z.string().nullish().nullable().openapi({ example: 'TUV SUD South Asia' }),
  certificateUrl: z.string().url().nullish().nullable(),
  certificateFileName: z.string().nullish().nullable(),
  status: z.enum(['scheduled', 'completed', 'cancelled']).nullish(),
}).openapi('CreateExternalTrainingInput')

const UpdateExternalTrainingInput = CreateExternalTrainingInput.partial().openapi('UpdateExternalTrainingInput')

/* ─────────── SKILL MATRIX ─────────── */

const CreateSkillMatrixInput = z.object({
  employeeId: z.string().uuid().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  employeeCode: z.string().nullish().openapi({ example: 'EMP-001' }),
  employeeName: z.string().min(1).openapi({ example: 'John Doe' }),
  department: z.string().nullish().openapi({ example: 'Manufacturing' }),
  level: z.string().nullish().openapi({ example: 'L2' }),
  role: z.string().nullish().openapi({ example: 'Shop Floor Supervisor' }),
  data: z.record(z.union([z.string(), z.number()])).nullish().openapi({ example: { 'Skill Level': 4 } }),
  remarks: z.string().nullish(),
}).openapi('CreateSkillMatrixInput')

const UpdateSkillMatrixInput = CreateSkillMatrixInput.partial().openapi('UpdateSkillMatrixInput')

/* ─────────── COMPETENCY ─────────── */

const CreateCompetencyInput = z.object({
  name: z.string().nullish().openapi({ example: 'CNC Programming' }),
  description: z.string().nullish(),
  category: z.string().nullish().openapi({ example: 'Technical' }),
  roleId: z.string().uuid().nullish().openapi({ example: '550e8400-e29b-41d4-a716-446655440000' }),
  eligibility: z.string().nullish().openapi({ example: 'Minimum 2 years CNC experience' }),
  basicSkill: z.string().nullish().openapi({ example: 'Blueprint reading, G-code basics' }),
  sortOrder: z.number().int().nonnegative().nullish(),
  isActive: z.boolean().nullish(),
}).openapi('CreateCompetencyInput')

const UpdateCompetencyInput = CreateCompetencyInput.partial().openapi('UpdateCompetencyInput')

module.exports = {
  CreateTrainingCategoryInput, UpdateTrainingCategoryInput,
  CreateTrainingItemInput, UpdateTrainingItemInput,
  CreateTrainingPlanInput, UpdateTrainingPlanInput,
  CreateTrainingAssignmentInput, UpdateTrainingAssignmentInput,
  UpdateTrainingRecordInput,
  CreateExternalTrainingInput, UpdateExternalTrainingInput,
  CreateSkillMatrixInput, UpdateSkillMatrixInput,
  CreateCompetencyInput, UpdateCompetencyInput,
}
