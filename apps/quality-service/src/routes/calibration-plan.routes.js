const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateCalibrationPlanInput, UpdateCalibrationPlanInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_CALIBRATION_PLAN_VIEW'), qualityController.findAllCalibrationPlans)
router.post('/', requirePermission('QUALITY_CALIBRATION_PLAN_CREATE'), validateZod(CreateCalibrationPlanInput), qualityController.createCalibrationPlan)
router.get('/:id', requirePermission('QUALITY_CALIBRATION_PLAN_VIEW'), qualityController.findCalibrationPlanById)
router.put('/:id', requirePermission('QUALITY_CALIBRATION_PLAN_EDIT'), validateZod(UpdateCalibrationPlanInput), qualityController.updateCalibrationPlan)
router.delete('/:id', requirePermission('QUALITY_CALIBRATION_PLAN_DELETE'), qualityController.deleteCalibrationPlan)

module.exports = router
