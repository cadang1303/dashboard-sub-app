import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { afterAll, vi } from 'vitest'
import * as schema from '../../server/database/schema'

/** Gives this test file its own fresh, migrated in-process Postgres; call before importing services. */
export async function useTestDb() {
  const client = new PGlite()
  const db = drizzle({ client, schema })
  await migrate(db, { migrationsFolder: join(import.meta.dirname, '../../drizzle') })
  vi.doMock('../../server/database', () => ({ db }))
  afterAll(() => client.close())
  return db
}
