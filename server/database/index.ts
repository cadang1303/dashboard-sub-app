import { attachDatabasePool } from '@vercel/functions'
import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import * as schema from './schema'

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')

// shortcut: 5 connections per function instance (Neon's pooler multiplexes them); raise if requests queue on the pool.
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 5000 })
// Without a listener, an idle connection closed by Neon (auto-suspend, pooler) is an uncaught error that kills the process.
pool.on('error', (error) => console.error('[db] idle client error:', error.message))
// Releases idle connections before a Vercel function is suspended; no-op elsewhere.
attachDatabasePool(pool)

export const db = drizzle({ client: pool, schema })
export type DatabaseClient = typeof db
