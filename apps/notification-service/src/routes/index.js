'use strict'

const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/notification.controller')

router.get('/smtp', ctrl.getSmtpConfig)
router.post('/smtp', ctrl.saveSmtpConfig)
router.post('/smtp/test', ctrl.testSmtp)

router.get('/preferences', ctrl.getPreferences)
router.put('/preferences/:eventKey', ctrl.updatePreference)

router.get('/logs', ctrl.getLogs)
router.post('/logs/:id/resend', ctrl.resendEmail)

router.post('/test-email', ctrl.sendTestEmail)

module.exports = router
