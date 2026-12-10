import { defaultDatabasePath } from '../../shared/constants'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import * as schema from './schema'

// Set DATABASE_PATH in the process environment for local and production runs.
// The default path is relative to the application's working directory.
const databasePath = resolve(
  process.env.DATABASE_PATH || defaultDatabasePath,
)

mkdirSync(dirname(databasePath), { recursive: true })

const sqlite = new Database(databasePath)

// WAL supports read/write coexistence. Foreign keys must be enabled explicitly
// so ON DELETE CASCADE and other FK constraints are enforced by SQLite.
sqlite.pragma('journal_mode = WAL')
sqlite.pragma('foreign_keys = ON')
sqlite.pragma('busy_timeout = 5000')
// Preserve 64-bit SQLite money integers; schema custom types map bounded
// counters/timestamps back to safe JS values.
sqlite.defaultSafeIntegers(true)

export const db = drizzle(sqlite, { schema })
export type DatabaseClient = typeof db
