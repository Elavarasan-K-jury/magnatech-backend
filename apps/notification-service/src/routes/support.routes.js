'use strict'

const express = require('express')
const { requireAuth } = require('../middleware')
const ctrl = require('../controllers/support.controller')

/**
 * Support tickets — proxied to the Master Controller (device surface).
 * Mounted at /api by routes/index.js; the gateway exposes it as
 * /api/v1/support/* (ERP frontend, same-origin).
 */
const router = express.Router()

router.get('/support/status', requireAuth, ctrl.status)
router.get('/support/tickets', requireAuth, ctrl.list)
router.get('/support/tickets/:id', requireAuth, ctrl.get)
router.post('/support/tickets', requireAuth, ctrl.create)
router.post('/support/tickets/:id/seen', requireAuth, ctrl.markSeen)
router.post('/support/tickets/:id/close', requireAuth, ctrl.close)
router.post('/support/tickets/:id/messages', requireAuth, ctrl.reply)

module.exports = router
