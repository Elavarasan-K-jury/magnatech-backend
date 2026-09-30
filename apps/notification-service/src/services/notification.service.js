'use strict'

const { QueryTypes } = require('sequelize')
const { AppError, NotFoundError } = require('@aerospace/shared-utils')
const { Notification, NotificationSetting, SINGLETON_ID, sequelize } = require('../models')

async function getSettings() {
  const [settings] = await NotificationSetting.findOrCreate({
    where: { id: SINGLETON_ID },
    defaults: { id: SINGLETON_ID, inAppEnabled: true },
  })
  return settings
}

async function updateSettings(patch) {
  const settings = await getSettings()
  await settings.update(patch)
  return settings
}

async function resolveRecipients(target = {}) {
  const ids = new Set()
  if (Array.isArray(target.userIds)) target.userIds.filter(Boolean).forEach((id) => ids.add(id))
  if (target.userId) ids.add(target.userId)
  if (target.role) {
    const rows = await sequelize.query(
      `SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id
       WHERE r.slug = :role AND u.deleted_at IS NULL`,
      { replacements: { role: target.role }, type: QueryTypes.SELECT }
    )
    rows.forEach((r) => ids.add(r.id))
  }
  return [...ids]
}

async function dispatch(payload) {
  const { eventKey, title, body, link, data, target } = payload || {}
  if (!eventKey || !title) throw new AppError('eventKey and title are required', 400)
  const settings = await getSettings()
  if (!settings.inAppEnabled) return { skipped: true, reason: 'in-app notifications are disabled' }
  const userIds = await resolveRecipients(target)
  if (!userIds.length) return { skipped: true, reason: 'no recipients resolved' }
  await Notification.bulkCreate(
    userIds.map((userId) => ({ eventKey, title, body: body || null, link: link || null, data: data || {}, userId }))
  )
  return { created: userIds.length }
}

async function listForUser(userId, limit = 20) {
  const settings = await getSettings()
  const [notifications, unreadCount] = await Promise.all([
    Notification.findAll({ where: { userId }, order: [['createdAt', 'DESC']], limit }),
    Notification.count({ where: { userId, readAt: null } }),
  ])
  return { enabled: settings.inAppEnabled, unreadCount, notifications }
}

async function markRead(userId, id) {
  const notification = await Notification.findOne({ where: { id, userId } })
  if (!notification) throw new NotFoundError('Notification')
  if (!notification.readAt) await notification.update({ readAt: new Date() })
  return notification
}

async function markAllRead(userId) {
  await Notification.update({ readAt: new Date() }, { where: { userId, readAt: null } })
}

module.exports = { getSettings, updateSettings, dispatch, listForUser, markRead, markAllRead }
