import { describe, expect, it } from 'vitest'
import { useTestDb } from '../helpers/test-db'
import { users } from '../../server/database/schema'

const db = await useTestDb()

describe('useTestDb', () => {
  it('gives each file a fresh database that the app module resolves to', async () => {
    expect(await db.select().from(users)).toEqual([])
    expect((await import('../../server/database')).db).toBe(db)
  })
})
