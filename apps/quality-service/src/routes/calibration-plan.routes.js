const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateCalibrationPlanInput, UpdateCalibrationPlanInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_CALIBRATION_PLAN_VIEW'), cacheMiddleware('quality:calibration-plans', 60), qualityController.findAllCalibrationPlans)
router.post('/', requirePermission('QUALITY_CALIBRATION_PLAN_CREATE'), validateZod(CreateCalibrationPlanInput), invalidateCache('quality:calibration-plans'), qualityController.createCalibrationPlan)
router.get('/:id', requirePermission('QUALITY_CALIBRATION_PLAN_VIEW'), cacheMiddleware('quality:calibration-plans', 120), qualityController.findCalibrationPlanById)
router.put('/:id', requirePermission('QUALITY_CALIBRATION_PLAN_EDIT'), validateZod(UpdateCalibrationPlanInput), invalidateCache('quality:calibration-plans'), qualityController.updateCalibrationPlan)
router.delete('/:id', requirePermission('QUALITY_CALIBRATION_PLAN_DELETE'), invalidateCache('quality:calibration-plans'), qualityController.deleteCalibrationPlan)

module.exports = router
