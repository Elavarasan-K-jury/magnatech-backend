'use strict'

const { EmailConfig, NotificationPreference, NotificationLog } = require('../models')
const { AppError } = require('@aerospace/shared-utils')
const { resetTransporter, testConnection, sendNotification, resendNotification } = require('../services/emailService')

exports.getSmtpConfig = async (req, res, next) => {
  try {
    const config = await EmailConfig.findOne({ where: { isActive: true }, order: [['createdAt', 'DESC']], attributes: { exclude: ['smtpPass'] } })
    res.json({ success: true, data: config })
  } catch (err) { next(err) }
}

exports.saveSmtpConfig = async (req, res, next) => {
  try {
    const { smtpHost, smtpPort, smtpUser, smtpPass, fromName, fromEmail, useTls } = req.body
    if (!smtpHost || !smtpPort || !smtpUser || !smtpPass || !fromEmail) {
      throw new AppError('All SMTP fields are required', 400)
    }
    await EmailConfig.update({ isActive: false }, { where: {} })
    const config = await EmailConfig.create({ smtpHost, smtpPort: parseInt(smtpPort), smtpUser, smtpPass, fromName: fromName || 'Aerospace ERP', fromEmail, useTls: useTls !== false, isActive: true })
    resetTransporter()
    res.json({ success: true, data: { id: config.id, smtpHost: config.smtpHost, smtpPort: config.smtpPort, fromName: config.fromName, fromEmail: config.fromEmail, useTls: config.useTls, isActive: config.isActive } })
  } catch (err) { next(err) }
}

exports.testSmtp = async (req, res, next) => {
  try {
    const { smtpHost, smtpPort, smtpUser, smtpPass, useTls } = req.body
    if (!smtpHost || !smtpPort || !smtpUser || !smtpPass) {
      throw new AppError('SMTP credentials required', 400)
    }
    await testConnection(smtpHost, parseInt(smtpPort), smtpUser, smtpPass, useTls !== false)
    res.json({ success: true, message: 'SMTP connection successful' })
  } catch (err) { next(new AppError(`SMTP test failed: ${err.message}`, 400)) }
}

exports.getPreferences = async (req, res, next) => {
  try {
    const prefs = await NotificationPreference.findAll({ order: [['category', 'ASC'], ['label', 'ASC']] })
    res.json({ success: true, data: prefs })
  } catch (err) { next(err) }
}

exports.updatePreference = async (req, res, next) => {
  try {
    const { eventKey } = req.params
    const pref = await NotificationPreference.findOne({ where: { eventKey } })
    if (!pref) throw new AppError('Notification preference not found', 404)
    const { isEnabled, recipients, ccRecipients, subjectTemplate } = req.body
    await pref.update({ isEnabled, recipients, ccRecipients, subjectTemplate })
    res.json({ success: true, data: pref })
  } catch (err) { next(err) }
}

exports.getLogs = async (req, res, next) => {
  try {
    const { eventKey, status, page = 1, limit = 50 } = req.query
    const where = {}
    if (eventKey) where.eventKey = eventKey
    if (status) where.status = status
    const offset = (page - 1) * limit
    const { rows, count } = await NotificationLog.findAndCountAll({ where, offset, limit: parseInt(limit), order: [['createdAt', 'DESC']] })
    res.json({ success: true, data: rows, total: count, page: parseInt(page), limit: parseInt(limit) })
  } catch (err) { next(err) }
}

exports.resendEmail = async (req, res, next) => {
  try {
    const { id } = req.params
    const log = await resendNotification(id)
    res.json({ success: true, data: log })
  } catch (err) { next(new AppError(err.message, 400)) }
}

exports.sendTestEmail = async (req, res, next) => {
  try {
    const { to, subject, body } = req.body
    if (!to) throw new AppError('Recipient email required', 400)
    const log = await sendNotification('test_email', { to, subject: subject || 'Test Email', body: body || 'This is a test email from Aerospace ERP.' })
    res.json({ success: true, data: log, message: 'Test email sent' })
  } catch (err) { next(new AppError(err.message, 400)) }
}
