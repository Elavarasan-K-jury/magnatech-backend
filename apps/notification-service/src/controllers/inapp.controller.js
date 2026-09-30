'use strict'

const service = require('../services/notification.service')

exports.list = async (req, res, next) => {
  try {
    const data = await service.listForUser(req.user.id)
    res.json({ success: true, data })
  } catch (err) { next(err) }
}

exports.markRead = async (req, res, next) => {
  try {
    const notification = await service.markRead(req.user.id, req.params.id)
    res.json({ success: true, data: notification })
  } catch (err) { next(err) }
}

exports.markAllRead = async (req, res, next) => {
  try {
    await service.markAllRead(req.user.id)
    res.json({ success: true, data: { ok: true } })
  } catch (err) { next(err) }
}

exports.getSettings = async (req, res, next) => {
  try {
    const settings = await service.getSettings()
    res.json({ success: true, data: { inAppEnabled: settings.inAppEnabled } })
  } catch (err) { next(err) }
}

exports.updateSettings = async (req, res, next) => {
  try {
    const { inAppEnabled } = req.body
    if (typeof inAppEnabled !== 'boolean') return res.status(400).json({ success: false, message: 'inAppEnabled must be a boolean' })
    const settings = await service.updateSettings({ inAppEnabled })
    res.json({ success: true, data: { inAppEnabled: settings.inAppEnabled } })
  } catch (err) { next(err) }
}

exports.dispatch = async (req, res, next) => {
  try {
    const result = await service.dispatch(req.body)
    res.json({ success: true, data: result })
  } catch (err) { next(err) }
}
