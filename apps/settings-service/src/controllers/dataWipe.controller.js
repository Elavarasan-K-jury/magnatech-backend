'use strict'

const { sendSuccess } = require('@aerospace/shared-utils')
const dataWipeService = require('../services/dataWipe.service')

class DataWipeController {
  async getStatus(_req, res, next) {
    try {
      const wipe = await dataWipeService.getStatus()
      sendSuccess(res, wipe, 'Data wipe status fetched')
    } catch (e) { next(e) }
  }

  async wipe(_req, res, next) {
    try {
      const row = await dataWipeService.performWipe(_req.user?.id || null)
      sendSuccess(res, dataWipeService.serialize(row), 'All business data deleted. Restore available for 15 days.', 201)
    } catch (e) { next(e) }
  }

  async revert(_req, res, next) {
    try {
      const row = await dataWipeService.performRevert()
      sendSuccess(res, dataWipeService.serialize(row), 'All data restored successfully')
    } catch (e) { next(e) }
  }
}

module.exports = new DataWipeController()
