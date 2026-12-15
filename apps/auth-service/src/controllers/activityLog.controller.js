const { sendSuccess, sendPaginated } = require('@aerospace/shared-utils')
const { activityLogService } = require('../services/activityLog.service')

class ActivityLogController {
  async list(req, res, next) {
    try {
      const result = await activityLogService.list(req.query)
      sendPaginated(res, result.logs, { total: result.total, page: result.page, limit: result.limit })
    } catch (error) {
      next(error)
    }
  }

  async users(req, res, next) {
    try {
      sendSuccess(res, await activityLogService.getUserOptions())
    } catch (error) {
      next(error)
    }
  }
}

const activityLogController = new ActivityLogController()

module.exports = { ActivityLogController, activityLogController }
