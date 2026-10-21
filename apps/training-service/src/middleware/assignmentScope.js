const { sendError } = require('@aerospace/shared-utils')
const { TrainingAssignment } = require('../models')

/**
 * A user is an "assignment manager" if they can create/edit assignments
 * (or have blanket admin access). Everyone else is an employee who must
 * only ever see their own trainings.
 */
function isAssignmentManager(req) {
  const perms = req.user?.permissions || []
  return perms.includes('ALL_ACCESS')
    || perms.includes('SYSTEM_ADMIN')
    || perms.includes('TRAINING_ASSIGNMENT_CREATE')
    || perms.includes('TRAINING_ASSIGNMENT_EDIT')
}

/**
 * Force the assignment list query to the caller's own userId for employees.
 * Must run BEFORE cacheMiddleware so the cache key (path + query) is
 * user-specific and one employee's list is never served to another.
 */
function scopeOwnAssignments(req, _res, next) {
  if (!isAssignmentManager(req)) {
    req.query.userId = req.user.id
  }
  next()
}

/**
 * Detail / records routes: employees may only fetch their own assignments.
 * Must run BEFORE cacheMiddleware so a cached cross-user response can never
 * be served. Non-owners get 404 (existence is not revealed).
 */
async function assertOwnAssignment(req, res, next) {
  try {
    if (isAssignmentManager(req)) return next()
    const id = req.params.id || req.params.assignmentId
    if (!id) return sendError(res, 'Training Assignment not found', 404)
    const row = await TrainingAssignment.findByPk(id, { attributes: ['id', 'userId'] })
    if (!row || row.userId !== req.user.id) {
      return sendError(res, 'Training Assignment not found', 404)
    }
    next()
  } catch (error) {
    next(error)
  }
}

module.exports = { isAssignmentManager, scopeOwnAssignments, assertOwnAssignment }
