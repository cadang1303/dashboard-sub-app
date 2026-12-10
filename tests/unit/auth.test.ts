import { describe, expect, it } from 'vitest'
import { useTestDb } from '../helpers/test-db'
import { loginSchema, registerSchema } from '#shared/schemas/auth'

// Point the app DB at a throwaway file before the service module opens it.
const db = await useTestDb('myr-auth-')
const { createUser, findUserByEmail, findUserById } = await import('../../server/services/auth')

describe('registerSchema', () => {
  const ok = { email: '  Person@Example.TEST ', password: 'Abcdefg1' }

  it('normalizes email to trimmed lowercase', () => {
    expect(registerSchema.parse(ok).email).toBe('person@example.test')
  })

  it.each([
    ['too short', 'Abcde1'],
    ['no uppercase', 'abcdefg1'],
    ['no lowercase', 'ABCDEFG1'],
    ['no digit', 'Abcdefgh'],
    ['too long', `Aa1${'x'.repeat(254)}`],
  ])('rejects a password that is %s', (_, password) => {
    expect(registerSchema.safeParse({ ...ok, password }).success).toBe(false)
  })

  it('rejects invalid email', () => {
    expect(registerSchema.safeParse({ ...ok, email: 'not-an-email' }).success).toBe(false)
  })
})

describe('loginSchema', () => {
  it('does not apply the password policy', () => {
    expect(loginSchema.safeParse({ email: 'a@b.test', password: 'x' }).success).toBe(true)
    expect(loginSchema.safeParse({ email: 'a@b.test', password: '' }).success).toBe(false)
  })
})

describe('auth service', () => {
  it('creates a user without exposing the password hash', () => {
    const user = createUser('owner@example.test', 'fake-hash')
    expect(user).not.toBeNull()
    expect(Object.keys(user!).sort()).toEqual(['defaultCurrency', 'email', 'emailVerified', 'id', 'timezone'])
    expect(findUserById(user!.id)?.passwordHash).toBe('fake-hash')
  })

  it('treats emails case-insensitively for duplicates and lookup', () => {
    expect(createUser('OWNER@example.test', 'other-hash')).toBeNull()
    expect(findUserByEmail('Owner@Example.Test')?.email).toBe('owner@example.test')
  })

  it('returns undefined for unknown users', () => {
    expect(findUserByEmail('nobody@example.test')).toBeUndefined()
    expect(findUserById('missing')).toBeUndefined()
  })
})
