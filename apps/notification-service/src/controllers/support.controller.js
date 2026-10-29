'use strict'

const { callMc, isConfigured } = require('../services/mcSupportClient')
const { supportConfig } = require('@aerospace/config')

/**
 * Support tickets — thin proxy between ERP users (their JWT is verified by
 * `requireAuth`) and the Master Controller's device surface.
 *
 * Identity is taken from the verified token (server-derived, never from the
 * body); pagination/filters pass through untouched.
 */

const requestContext = (req) => {
  const user = req.user || {}
  const name = typeof user.firstName === 'string' ? [user.firstName, user.lastName].filter(Boolean).join(' ') : ''
  return {
    requesterUserId: user.id,
    requesterEmail: user.email || null,
    ...(name ? { requesterName: name } : {}),
  }
}

const pass = (res, { data, meta }) => {
  res.json(meta === undefined ? { success: true, data } : { success: true, data, meta })
}

const list = async (req, res, next) => {
  try {
    const params = new URLSearchParams()
    for (const key of ['page', 'pageSize', 'search', 'status']) {
      if (req.query[key] !== undefined && req.query[key] !== '') params.set(key, req.query[key])
    }
    const query = params.toString()
    pass(res, await callMc('GET', `/api/device/support/tickets${query ? `?${query}` : ''}`))
  } catch (err) {
    next(err)
  }
}

const get = async (req, res, next) => {
  try {
    pass(res, await callMc('GET', `/api/device/support/tickets/${req.params.id}`))
  } catch (err) {
    next(err)
  }
}

const create = async (req, res, next) => {
  try {
    const payload = { ...req.body, ...requestContext(req) }
    const result = await callMc('POST', '/api/device/support/tickets', payload)
    pass(res, result)
  } catch (err) {
    next(err)
  }
}

const reply = async (req, res, next) => {
  try {
    pass(res, await callMc('POST', `/api/device/support/tickets/${req.params.id}/messages`, req.body))
  } catch (err) {
    next(err)
  }
}

/** The customer opened the thread — clears the unread badge in My tickets. */
const markSeen = async (req, res, next) => {
  try {
    pass(res, await callMc('POST', `/api/device/support/tickets/${req.params.id}/seen`, {}))
  } catch (err) {
    next(err)
  }
}

/** The customer closed their own ticket from the widget (not an issue). */
const close = async (req, res, next) => {
  try {
    pass(res, await callMc('POST', `/api/device/support/tickets/${req.params.id}/close`, {}))
  } catch (err) {
    next(err)
  }
}

/**
 * Channel status for the widget — `available: false` means no Master Controller
 * is configured (ERP-only install), so the widget swaps every MC-backed form
 * for the WhatsApp fallback line from SUPPORT_WHATSAPP_NUMBER.
 */
const status = (req, res) => {
  res.json({
    success: true,
    data: { available: isConfigured(), whatsappNumber: supportConfig.whatsappNumber },
  })
}

module.exports = { list, get, create, reply, markSeen, close, status }
