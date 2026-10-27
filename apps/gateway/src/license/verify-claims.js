'use strict';

/**
 * Ed25519 verification of Master-Controller-signed claims.
 * Mirrors MC `signing.service`: canonicalize (recursively sorted keys) →
 * JSON.stringify → crypto.verify(null, …) with a base64 signature.
 *
 * Used to prove cached verdicts in memory/Redis were produced by MC —
 * anybody who edits local cache data without the MC private key fails here.
 */

const crypto = require('crypto');

const canonicalize = (value) => {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(canonicalize);
  return Object.keys(value)
    .sort()
    .reduce((acc, key) => {
      acc[key] = canonicalize(value[key]);
      return acc;
    }, {});
};

const canonicalJson = (claims) => JSON.stringify(canonicalize(claims));

const verifyClaims = (claims, signature, publicKeyPem) => {
  try {
    if (!claims || typeof claims !== 'object') return false;
    if (typeof signature !== 'string' || !signature) return false;
    if (typeof publicKeyPem !== 'string' || !publicKeyPem) return false;
    return crypto.verify(
      null,
      Buffer.from(canonicalJson(claims), 'utf8'),
      publicKeyPem,
      Buffer.from(signature, 'base64')
    );
  } catch (_) {
    return false;
  }
};

module.exports = { verifyClaims, canonicalJson };
