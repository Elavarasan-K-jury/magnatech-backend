'use strict'

const { AsyncLocalStorage } = require('node:async_hooks')
const { sendError } = require('./response')

const plantContextStorage = new AsyncLocalStorage()
const NO_PLANT_ID = '00000000-0000-0000-0000-000000000000'

function getPlantContext() {
  return plantContextStorage.getStore() || null
}

function runWithPlantContext(context, fn) {
  return plantContextStorage.run(context, fn)
}

function getPlantCode() {
  const context = getPlantContext()
  if (!context?.plantCode) return null
  return String(context.plantCode).trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '')
}

function getPlantSqlFilter(column = 'plant_id', param = 'plantScopeId') {
  const context = getPlantContext()
  if (!context || context.allPlants) return { clause: '', replacements: {} }
  return {
    clause: ` AND ${column} = :${param}`,
    replacements: { [param]: context.plantId || NO_PLANT_ID },
  }
}

/**
 * Resolve the plant context for a request from token claims and X-Plant-Id.
 *
 * Rules:
 * - "all" is only valid for users with all-plant access; it is read-only by convention.
 * - Explicit plant ids must be present in the token's plant claims unless the user
 *   has all-plant access.
 * - Without an explicit selection, use the primary plant, then the first plant.
 * - Users with all-plant access and no assigned plants default to the all-plants view.
 */
function resolvePlantContext({
  plantIds = [],
  primaryPlantId = null,
  plantCodes = {},
  allPlants = false,
  requestedPlantId = null,
  singlePlant = false,
} = {}) {
  const ids = [...new Set((Array.isArray(plantIds) ? plantIds : []).filter(Boolean))]
  const requested = requestedPlantId == null ? null : String(requestedPlantId).trim()
  const codes = plantCodes && typeof plantCodes === 'object' ? plantCodes : {}
  const base = { plantIds: ids, primaryPlantId: primaryPlantId || null }

  // Single-facility mode: ignore any client-supplied selection (including
  // stale "all" values) and always resolve to one plant.
  if (singlePlant) {
    const plantId = primaryPlantId && (allPlants || ids.includes(primaryPlantId))
      ? primaryPlantId
      : (ids[0] || null)
    return {
      plantIds: plantId ? [plantId] : [],
      primaryPlantId: plantId,
      plantId,
      plantCode: plantId ? (codes[plantId] || null) : null,
      allPlants: false,
      error: null,
    }
  }

  if (requested === 'all') {
    if (!allPlants) {
      return { ...base, plantId: null, plantCode: null, allPlants: false, error: 'Plant selection is not permitted' }
    }
    return { ...base, plantId: null, plantCode: null, allPlants: true, error: null }
  }

  if (requested) {
    if (!allPlants && !ids.includes(requested)) {
      return { ...base, plantId: null, plantCode: null, allPlants: false, error: 'You do not have access to the selected plant' }
    }
    return { ...base, plantId: requested, plantCode: codes[requested] || null, allPlants: false, error: null }
  }

  if (primaryPlantId && (allPlants || ids.includes(primaryPlantId))) {
    return { ...base, plantId: primaryPlantId, plantCode: codes[primaryPlantId] || null, allPlants: false, error: null }
  }

  if (ids.length > 0) {
    return { ...base, plantId: ids[0], plantCode: codes[ids[0]] || null, allPlants: false, error: null }
  }

  return { ...base, plantId: null, plantCode: null, allPlants: Boolean(allPlants), error: null }
}

/**
 * Access tokens are stamped with the deployment's organisation mode. Reject
 * tokens minted under a different mode so flipping MULTI_LEVEL_ORG cannot
 * leave stale multi-plant claims usable. Legacy tokens without the claim are
 * accepted only in multi-plant mode (the pre-flag default).
 */
function isOrgModeCompatible(decoded, features) {
  const expected = features?.multiLevelOrg === false ? 'single' : 'multi'
  if (!decoded?.orgMode) return expected === 'multi'
  return decoded.orgMode === expected
}

function attachPlantContext(req, res, next, { requireForWrites = false, singlePlant = false } = {}) {
  const context = resolvePlantContext({
    plantIds: req.user?.plantIds,
    primaryPlantId: req.user?.primaryPlantId,
    plantCodes: req.user?.plantCodes,
    allPlants: req.user?.allPlants,
    requestedPlantId: req.get('X-Plant-Id') || req.query?.plantId || null,
    singlePlant,
  })

  if (context.error) return sendError(res, context.error, 403)

  if (requireForWrites && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && !context.plantId) {
    return sendError(res, 'Select a plant before continuing', 400)
  }

  req.plant = context
  return plantContextStorage.run(context, next)
}

/**
 * Guard write endpoints that must target exactly one plant. For users with
 * all-plant access, a concrete plant selection is still required.
 */
function requirePlantContext(req, res, next) {
  if (!req.plant?.plantId) {
    return sendError(res, 'Select a plant before continuing', 400)
  }
  next()
}

module.exports = { resolvePlantContext, attachPlantContext, requirePlantContext, isOrgModeCompatible, getPlantContext, runWithPlantContext, getPlantCode, getPlantSqlFilter }
