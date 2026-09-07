'use strict'

const nodemailer = require('nodemailer')
const { EmailConfig, NotificationPreference, NotificationLog } = require('../models')
const { renderSubject, renderHtml } = require('../templates/emailTemplates')
const { emitEvent } = require('@aerospace/shared-utils')

let transporter = null

async function getTransporter() {
  if (transporter) return transporter
  const config = await EmailConfig.findOne({ where: { isActive: true }, order: [['createdAt', 'DESC']] })
  if (!config) return null

  transporter = nodemailer.createTransport({
    host: config.smtpHost,
    port: config.smtpPort,
    secure: config.smtpPort === 465,
    auth: { user: config.smtpUser, pass: config.smtpPass },
    tls: { rejectUnauthorized: config.useTls },
  })
  return transporter
}

function resetTransporter() {
  transporter = null
}

async function testConnection(host, port, user, pass, useTls) {
  const testTransporter = nodemailer.createTransport({
    host,
    port: parseInt(port),
    secure: parseInt(port) === 465,
    auth: { user, pass },
    tls: { rejectUnauthorized: useTls },
    connectionTimeout: 10000,
  })
  await testTransporter.verify()
  return true
}

async function sendNotification(eventKey, data) {
  const preference = await NotificationPreference.findOne({ where: { eventKey } })
  if (!preference || !preference.isEnabled) return null

  const log = await NotificationLog.create({
    eventKey,
    subject: renderSubject(eventKey, data),
    recipients: preference.recipients || [],
    ccRecipients: preference.ccRecipients || [],
    status: 'pending',
  })

  try {
    const transport = await getTransporter()
    if (!transport) {
      await log.update({ status: 'failed', error: 'No SMTP configuration found', sentAt: new Date() })
      return null
    }

    const subject = preference.subjectTemplate
      ? preference.subjectTemplate.replace(/\{\{(\w+)\}\}/g, (_, k) => data[k] || '')
      : renderSubject(eventKey, data)

    await transport.sendMail({
      from: `"${transport.options.auth?.user || 'Aerospace ERP'}" <${transport.options.auth?.user || 'erp@localhost'}>`,
      to: (preference.recipients || []).join(', '),
      cc: (preference.ccRecipients || []).join(', ') || undefined,
      subject,
      html: renderHtml(eventKey, data),
    })

    await log.update({ status: 'sent', sentAt: new Date() })
    return log
  } catch (err) {
    await log.update({ status: 'failed', error: err.message, sentAt: new Date() })
    console.warn(`[Notification] Email send failed for ${eventKey}:`, err.message)
    return null
  }
}

async function resendNotification(logId) {
  const log = await NotificationLog.findByPk(logId)
  if (!log) throw new Error('Log not found')

  const transport = await getTransporter()
  if (!transport) throw new Error('No SMTP configuration')

  await transport.sendMail({
    from: `"${transport.options.auth?.user || 'Aerospace ERP'}" <${transport.options.auth?.user || 'erp@localhost'}>`,
    to: (log.recipients || []).join(', '),
    cc: (log.ccRecipients || []).join(', ') || undefined,
    subject: log.subject,
    html: renderHtml(log.eventKey, {}),
  })

  await log.update({ status: 'sent', sentAt: new Date() })
  return log
}

module.exports = { resetTransporter, testConnection, sendNotification, resendNotification }
