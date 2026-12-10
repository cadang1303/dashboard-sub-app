import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { afterAll } from 'vitest'

/** Points the app database at a fresh migrated temp file for this test file; call before importing services. */
export async function useTestDb(prefix: string) {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  process.env.DATABASE_PATH = join(dir, 'test.db')
  const { db } = await import('../../server/database')
  migrate(db, { migrationsFolder: join(import.meta.dirname, '../../drizzle') })
  afterAll(() => {
    db.$client.close()
    rmSync(dir, { recursive: true, force: true })
  })
  return db
}
