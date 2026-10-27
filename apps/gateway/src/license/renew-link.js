'use strict';

/**
 * POST /api/v1/license/renew-link — public (like status): powers the ERP
 * `/license` "Renew licence" button without any portal session.
 *
 * Forwards to MC `POST /api/device/renew-link` over the device channel and
 * returns MC's payload unchanged: either `{ onlinePaymentsEnabled: true,
 * url, … }` (customer opens the pay page → Razorpay) or
 * `{ onlinePaymentsEnabled: false, contactEmail/Phone/Message }` when
 * checkout is off — never any MC console URL.
 */

const { config } = require('../config');
const { getClient } = require('./client');

const renewLinkHandler = async (req, res) => {
  const guard = config.licenseGuard;
  if (!guard.active) {
    return res.status(200).json({
      success: true,
      data: { enforced: false, onlinePaymentsEnabled: false },
    });
  }

  try {
    // Route-level express.json() parsed the optional { returnUrl } (the ERP
    // page that opened the checkout — MC forwards it to the pay page).
    const body = req.body && typeof req.body.returnUrl === 'string'
      ? { returnUrl: req.body.returnUrl }
      : undefined;
    const resp = await getClient().renewLink(body);
    return res.status(200).json(resp);
  } catch (err) {
    if (err.code === 'E_DEVICE_REJECTED') {
      // Installation credential revoked/deactivated — authoritative MC answer.
      return res
        .status(403)
        .json({ success: false, error: 'Device credential rejected', code: 'E_DEVICE_REJECTED' });
    }
    if (err.code === 'E_CIRCUIT_OPEN' || err.code === 'E_MC_UNREACHABLE') {
      return res.status(503).json({
        success: false,
        message: 'Master Controller unreachable — please try again shortly.',
        code: err.code,
      });
    }
    // MC answered with a 4xx (e.g. perpetual / non-renewable subscription) —
    // pass its envelope straight through so the ERP can show the message.
    const status = err.response && err.response.status;
    if (status && err.response.data) {
      return res.status(status).json(err.response.data);
    }
    console.error('[license] renew-link error:', err.message);
    return res.status(502).json({ success: false, error: 'Could not start online renewal' });
  }
};

module.exports = { renewLinkHandler };
