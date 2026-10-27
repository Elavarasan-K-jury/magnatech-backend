'use strict'

const express = require('express')
const router = express.Router()
const ctrl = require('../controllers/notification.controller')
const inapp = require('../controllers/inapp.controller')
const { requireAuth, requireInternal } = require('../middleware')
const { requirePermission } = require('@aerospace/shared-utils')

/* ─── In-app notifications ─── */
router.get('/settings', requireAuth, inapp.getSettings)
router.put('/settings', requirePermission('SETTINGS_NOTIFICATION_MANAGE'), inapp.updateSettings)
router.patch('/read-all', requireAuth, inapp.markAllRead)
router.patch('/:id/read', requireAuth, inapp.markRead)
router.get('/', requireAuth, inapp.list)

/* ─── Internal service-to-service dispatch ─── */
router.post('/internal/notifications/dispatch', requireInternal, inapp.dispatch)

/* ─── Email / preferences / logs ─── */
router.get('/smtp', ctrl.getSmtpConfig)
router.post('/smtp', ctrl.saveSmtpConfig)
router.post('/smtp/test', ctrl.testSmtp)

router.get('/preferences', ctrl.getPreferences)
router.put('/preferences/:eventKey', ctrl.updatePreference)

router.get('/logs', ctrl.getLogs)
router.post('/logs/:id/resend', ctrl.resendEmail)

router.post('/test-email', ctrl.sendTestEmail)

/* ─── Support tickets (proxied to the Master Controller, device auth) ─── */
router.use(require('./support.routes'))

module.exports = router
