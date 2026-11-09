'use strict'

const { generateTemporaryPassword } = require('../utils/tempPassword')

describe('temporary passwords', () => {
  test('are long, mixed-class and unique', () => {
    const first = generateTemporaryPassword()
    const second = generateTemporaryPassword()

    expect(first).toHaveLength(20)
    expect(first).not.toBe(second)
    expect(first).toMatch(/[A-Z]/)
    expect(first).toMatch(/[a-z]/)
    expect(first).toMatch(/[2-9]/)
    expect(first).toMatch(/[!@#$%^&*]/)
    expect(first).not.toMatch(/[0O1lI]/)
  })

  test('never generates a short password even if asked', () => {
    expect(generateTemporaryPassword(1)).toHaveLength(12)
  })
})
