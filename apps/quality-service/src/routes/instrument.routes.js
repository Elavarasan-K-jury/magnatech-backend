const { Router } = require('express')
const { qualityController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateInstrumentInput, UpdateInstrumentInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('QUALITY_INSTRUMENT_VIEW'), qualityController.findAllInstruments)
router.post('/', requirePermission('QUALITY_INSTRUMENT_CREATE'), validateZod(CreateInstrumentInput), qualityController.createInstrument)
router.get('/:id', requirePermission('QUALITY_INSTRUMENT_VIEW'), qualityController.findInstrumentById)
router.put('/:id', requirePermission('QUALITY_INSTRUMENT_EDIT'), validateZod(UpdateInstrumentInput), qualityController.updateInstrument)
router.delete('/:id', requirePermission('QUALITY_INSTRUMENT_DELETE'), qualityController.deleteInstrument)

module.exports = router
