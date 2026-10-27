'use strict';

/**
 * Plan-based feature gating (licence.md §7d).
 *
 * claims.features comes from `subscription_plan.features.modules` filtered to
 * `erp.*` codes. `null` = plan does not use the scheme → gating OFF (safe
 * default: existing plans without erp.* modules keep full access).
 *
 * Codes MUST be explicit here — an unmapped path is core (never blocked).
 */

const FEATURE_BY_PREFIX = [
  ['/api/v1/materials', 'erp.materials'],
  ['/api/v1/sales', 'erp.sales'],
  ['/api/v1/engineering', 'erp.engineering'],
  ['/api/v1/production', 'erp.production'],
  ['/api/v1/maintenance', 'erp.maintenance'],
  ['/api/v1/quality', 'erp.quality'],
  ['/api/v1/settings', 'erp.settings'],
  ['/api/v1/training', 'erp.training'],
  ['/api/v1/notifications', 'erp.notifications'],
  ['/api/v1/files', 'erp.files'],
  ['/api/v1/uploads', 'erp.files'],
];

/** Returns required feature code for a path, or null (core / unknown). */
const requiredFeature = (path) => {
  for (const [prefix, feature] of FEATURE_BY_PREFIX) {
    if (path === prefix || path.startsWith(prefix + '/')) return feature;
  }
  return null;
};

/**
 * @returns {null|{ok:true}|{ok:false, required:string}}
 *  null → no gating for this path or plan has no erp.* features.
 */
const check = (path, features) => {
  if (!Array.isArray(features)) return null; // null/undefined → gating off
  const need = requiredFeature(path);
  if (!need) return null;
  return features.includes(need) ? { ok: true } : { ok: false, required: need };
};

module.exports = { check, requiredFeature, FEATURE_BY_PREFIX };
