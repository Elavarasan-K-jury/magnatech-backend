const { plantService } = require('../services')
const { sendSuccess, sendPaginated } = require('@aerospace/shared-utils')

class PlantController {
  async findAll(req, res, next) {
    try {
      const result = await plantService.findAll(req.query)
      sendPaginated(res, result.plants, { total: result.total, page: result.page, limit: result.limit })
    } catch (error) { next(error) }
  }

  async getOptions(_req, res, next) {
    try { sendSuccess(res, await plantService.findOptions()) }
    catch (error) { next(error) }
  }

  async findById(req, res, next) {
    try { sendSuccess(res, await plantService.findById(req.params.id)) }
    catch (error) { next(error) }
  }

  async create(req, res, next) {
    try { sendSuccess(res, await plantService.create(req.body), 'Plant created', 201) }
    catch (error) { next(error) }
  }

  async update(req, res, next) {
    try { sendSuccess(res, await plantService.update(req.params.id, req.body), 'Plant updated') }
    catch (error) { next(error) }
  }

  async delete(req, res, next) {
    try { await plantService.delete(req.params.id); sendSuccess(res, null, 'Plant deleted') }
    catch (error) { next(error) }
  }

  async toggleStatus(req, res, next) {
    try { sendSuccess(res, await plantService.toggleStatus(req.params.id), 'Plant status updated') }
    catch (error) { next(error) }
  }
}

module.exports = { PlantController, plantController: new PlantController() }
