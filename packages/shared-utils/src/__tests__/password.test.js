const bcrypt = require('bcrypt')
const argon2 = require('argon2')

const {
  PASSWORD_HASH_CONFIG,
  hashPassword,
  verifyPassword,
  needsPasswordRehash,
  isBcryptHash,
  isArgon2Hash,
  isArgon2idHash,
} = require('../password')

function parseArgon2Hash(hash) {
  const parts = hash.split('$')
  const [, algorithm, version, params, salt, digest] = parts
  return {
    algorithm,
    version,
    params,
    salt: Buffer.from(salt, 'base64'),
    digest: Buffer.from(digest, 'base64'),
  }
}

describe('password hashing', () => {
  describe('Argon2id', () => {
    it('hashes with Argon2id and the configured parameters', async () => {
      const hash = await hashPassword('CorrectHorseBatteryStaple!')

      expect(PASSWORD_HASH_CONFIG).toEqual({
        algorithm: 'argon2id',
        version: 19,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
        saltLength: 16,
        hashLength: 32,
      })
      expect(isArgon2idHash(hash)).toBe(true)
      expect(isArgon2Hash(hash)).toBe(true)
      expect(isBcryptHash(hash)).toBe(false)
      expect(hash.startsWith('$argon2id$v=19$m=19456,t=2,p=1$')).toBe(true)

      const parsed = parseArgon2Hash(hash)
      expect(parsed.salt).toHaveLength(16)
      expect(parsed.digest).toHaveLength(32)
    })

    it('verifies a correct password', async () => {
      const hash = await hashPassword('CorrectHorseBatteryStaple!')
      await expect(verifyPassword('CorrectHorseBatteryStaple!', hash)).resolves.toBe(true)
    })

    it('rejects an incorrect password', async () => {
      const hash = await hashPassword('CorrectHorseBatteryStaple!')
      await expect(verifyPassword('WrongPassword!', hash)).resolves.toBe(false)
    })

    it('uses a unique salt for every hash', async () => {
      const first = await hashPassword('SamePassword!')
      const second = await hashPassword('SamePassword!')

      expect(first).not.toBe(second)
      expect(parseArgon2Hash(first).salt).not.toEqual(parseArgon2Hash(second).salt)
    })

    it('produces different hashes for different passwords', async () => {
      const first = await hashPassword('PasswordOne!')
      const second = await hashPassword('PasswordTwo!')

      expect(first).not.toBe(second)
    })

    it('handles malformed and unsupported hashes safely', async () => {
      const malformed = [
        '',
        'plaintext-password',
        '$2b$10$invalid',
        '$argon2id$v=19$m=19456,t=2,p=1$not-base64$not-base64',
        '$argon2id$v=19$m=bad,t=2,p=1$c2FsdHNhbHRzYWx0c2FsdA$ZGlnZXN0ZGlnZXN0ZGlnZXN0ZGlnZXN0ZGlnZXN0ZGlnZXN0',
      ]

      for (const hash of malformed) {
        await expect(verifyPassword('password', hash)).resolves.toBe(false)
      }

      await expect(verifyPassword('password', null)).resolves.toBe(false)
      await expect(verifyPassword(null, await hashPassword('password'))).resolves.toBe(false)
    })

    it('does not require a rehash for current Argon2id parameters', async () => {
      const hash = await hashPassword('CorrectHorseBatteryStaple!')
      expect(needsPasswordRehash(hash)).toBe(false)
    })

    it('requires a rehash for weaker Argon2 parameters', async () => {
      const weakHash = await argon2.hash('CorrectHorseBatteryStaple!', {
        type: argon2.argon2id,
        memoryCost: 8192,
        timeCost: 1,
        parallelism: 1,
        hashLength: 32,
      })

      expect(needsPasswordRehash(weakHash)).toBe(true)
    })

    it('requires a rehash when the digest length is below the configured target', async () => {
      const shortHash = await argon2.hash('CorrectHorseBatteryStaple!', {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
        hashLength: 16,
      })

      expect(needsPasswordRehash(shortHash)).toBe(true)
    })

    it('requires a rehash for non-Argon2id variants', async () => {
      const argon2iHash = await argon2.hash('CorrectHorseBatteryStaple!', {
        type: argon2.argon2i,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
        hashLength: 32,
      })

      expect(needsPasswordRehash(argon2iHash)).toBe(true)
    })

    it('rejects empty and non-string passwords', async () => {
      await expect(hashPassword('')).rejects.toThrow(TypeError)
      await expect(hashPassword(null)).rejects.toThrow(TypeError)
    })
  })

  describe('bcrypt compatibility', () => {
    it('verifies an existing bcrypt hash', async () => {
      const legacyHash = await bcrypt.hash('LegacyPassword!', 10)

      expect(isBcryptHash(legacyHash)).toBe(true)
      expect(isArgon2Hash(legacyHash)).toBe(false)
      await expect(verifyPassword('LegacyPassword!', legacyHash)).resolves.toBe(true)
    })

    it('rejects an incorrect bcrypt password without changing the hash', async () => {
      const legacyHash = await bcrypt.hash('LegacyPassword!', 10)

      await expect(verifyPassword('WrongPassword!', legacyHash)).resolves.toBe(false)
      expect(legacyHash.startsWith('$2')).toBe(true)
      await expect(verifyPassword('LegacyPassword!', legacyHash)).resolves.toBe(true)
    })

    it.each([
      ['$2a$', '$2a$10$CRRJittm/NFn.QMwcI.0Y.abbir1A0FxT4OkLABE2yqq1CR.RPkRO'],
      ['$2b$', '$2b$10$TQpcEIdgp8rViyF0ZZms2ODUqB7NgOhRzwVod.HSUXqIRgInlOTlG'],
      ['$2y$', '$2y$10$CRRJittm/NFn.QMwcI.0Y.abbir1A0FxT4OkLABE2yqq1CR.RPkRO'],
    ])('verifies a genuine %s hash', async (prefix, legacyHash) => {
      expect(legacyHash.startsWith(prefix)).toBe(true)
      expect(isBcryptHash(legacyHash)).toBe(true)
      await expect(verifyPassword('LegacyPassword!', legacyHash)).resolves.toBe(true)
      await expect(verifyPassword('WrongPassword!', legacyHash)).resolves.toBe(false)
      expect(needsPasswordRehash(legacyHash)).toBe(true)
    })

    it('requires a rehash for every bcrypt hash', async () => {
      const legacyHash = await bcrypt.hash('LegacyPassword!', 10)
      expect(needsPasswordRehash(legacyHash)).toBe(true)
    })

    it('never treats a bcrypt hash as Argon2id', async () => {
      const legacyHash = await bcrypt.hash('LegacyPassword!', 10)
      expect(isArgon2idHash(legacyHash)).toBe(false)
    })
  })
})
