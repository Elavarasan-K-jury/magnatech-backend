const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateInstrumentInput, UpdateInstrumentInput, CreateCalibrationHistoryInput } = require('../schemas')
const { cacheMiddleware, invalidateCache } = require('@aerospace/shared-utils')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_INSTRUMENT_VIEW'), cacheMiddleware('quality:instruments', 60), qualityController.findAllInstruments)
router.post('/', requirePermission('QUALITY_INSTRUMENT_CREATE'), validateZod(CreateInstrumentInput), invalidateCache('quality:instruments'), qualityController.createInstrument)
router.get('/options', qualityController.getInstrumentOptions)
router.get('/:id', requirePermission('QUALITY_INSTRUMENT_VIEW'), cacheMiddleware('quality:instruments', 120), qualityController.findInstrumentById)
router.get('/:id/calibrations', requirePermission('QUALITY_INSTRUMENT_VIEW'), cacheMiddleware('quality:instruments', 120), qualityController.findCalibrationHistoryByInstrument)
router.post('/:id/calibrations', requirePermission('QUALITY_INSTRUMENT_CREATE'), validateZod(CreateCalibrationHistoryInput), invalidateCache('quality:instruments'), qualityController.createCalibrationHistory)
router.put('/:id', requirePermission('QUALITY_INSTRUMENT_EDIT'), validateZod(UpdateInstrumentInput), invalidateCache('quality:instruments'), qualityController.updateInstrument)
router.delete('/:id', requirePermission('QUALITY_INSTRUMENT_DELETE'), invalidateCache('quality:instruments'), qualityController.deleteInstrument)

module.exports = router
