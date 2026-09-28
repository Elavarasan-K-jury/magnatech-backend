const { Router } = require('express')
const { engineeringController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateEngineeringChangeNoteInput, UpdateEngineeringChangeNoteInput, UpdateActionStatusInput } = require('../schemas')
const { cacheMiddleware, invalidateCache, sendError } = require('@aerospace/shared-utils')
const { EngineeringChangeAction } = require('../models')

const router = Router()
router.use(authenticate)

// View ECNs: ECN_VIEW holders, ECN approvers, admins, or employees assigned to at least one action
const requireEcnView = async (req, res, next) => {
  try {
    const perms = req.user?.permissions || []
    if (perms.includes('ENGINEERING_ECN_VIEW') || perms.includes('ECN_APPROVE') || perms.includes('SYSTEM_ADMIN') || perms.includes('ALL_ACCESS')) return next()
    const assigned = await EngineeringChangeAction.findOne({ where: { employeeId: req.user?.id } })
    if (assigned) return next()
    return sendError(res, 'Insufficient permissions', 403)
  } catch (err) { return next(err) }
}

router.get('/', requireEcnView, cacheMiddleware('engineering:ecns', 60), engineeringController.findAllEngineeringChangeNotes)
router.post('/', requirePermission('ENGINEERING_ECN_CREATE'), validateZod(CreateEngineeringChangeNoteInput), invalidateCache('engineering:ecns'), engineeringController.createEngineeringChangeNote)
router.get('/:id', requireEcnView, cacheMiddleware('engineering:ecns', 120), engineeringController.findEngineeringChangeNoteById)
router.put('/:id', requirePermission('ENGINEERING_ECN_EDIT'), validateZod(UpdateEngineeringChangeNoteInput), invalidateCache('engineering:ecns'), engineeringController.updateEngineeringChangeNote)
router.post('/:id/approve', requirePermission('ECN_APPROVE'), invalidateCache('engineering:ecns'), engineeringController.approveEngineeringChangeNote)
router.put('/:id/actions/:actionId/status', validateZod(UpdateActionStatusInput), invalidateCache('engineering:ecns'), engineeringController.updateEngineeringChangeActionStatus)
router.delete('/:id', requirePermission('ENGINEERING_ECN_DELETE'), invalidateCache('engineering:ecns'), engineeringController.deleteEngineeringChangeNote)

module.exports = router
