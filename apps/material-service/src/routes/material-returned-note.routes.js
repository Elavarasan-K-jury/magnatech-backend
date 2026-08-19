const { Router } = require('express')
const { materialController } = require('../controllers')
const { authenticate, requirePermission, validateZod } = require('../middleware')
const { CreateMaterialReturnedNoteInput, UpdateMaterialReturnedNoteInput } = require('../schemas')

const router = Router()
router.use(authenticate)

router.get('/', requirePermission('MATERIAL_RETURNED_NOTES_VIEW'), materialController.findAllMaterialReturnedNotes)
router.post('/', requirePermission('MATERIAL_RETURNED_NOTES_CREATE'), validateZod(CreateMaterialReturnedNoteInput), materialController.createMaterialReturnedNote)
router.get('/:id', requirePermission('MATERIAL_RETURNED_NOTES_VIEW'), materialController.findMaterialReturnedNoteById)
router.put('/:id', requirePermission('MATERIAL_RETURNED_NOTES_EDIT'), validateZod(UpdateMaterialReturnedNoteInput), materialController.updateMaterialReturnedNote)
router.delete('/:id', requirePermission('MATERIAL_RETURNED_NOTES_DELETE'), materialController.deleteMaterialReturnedNote)

module.exports = router