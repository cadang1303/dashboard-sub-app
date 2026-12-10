import Database from 'better-sqlite3'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { maxReminderDays } from '#shared/constants'

const dir = join(__dirname, '../../drizzle')
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
const migration = (prefix: string) => readFileSync(join(dir, files.find((f) => f.startsWith(prefix))!), 'utf8')

function apply(db: Database.Database, sql: string) {
  for (const statement of sql.split('--> statement-breakpoint')) {
    if (statement.trim()) db.exec(statement)
  }
}

function openAt(prefixes: string[]) {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  for (const p of prefixes) apply(db, migration(p))
  return db
}

const tableSql = (db: Database.Database, name: string) =>
  (db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) as { sql: string } | undefined)?.sql

function seedUser(db: Database.Database, id: string, email: string) {
  const now = Date.now()
  db.prepare('INSERT INTO users (id, email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run(id, email, 'fake-hash', now, now)
}

describe('migrations', () => {
  it('apply cleanly in order on an empty database', () => {
    const db = openAt(files.map((f) => f.slice(0, 4)))
    expect(db.pragma('foreign_key_check')).toEqual([])
    for (const t of ['users', 'subscriptions', 'warranties', 'audit_events', 'auth_tokens', 'fx_rates', 'expenses']) {
      expect(tableSql(db, t)).toBeTruthy()
    }
    db.close()
  })

  it('caps reminder_days at the same value the app validates against', () => {
    const db = openAt(files.map((f) => f.slice(0, 4)))
    expect(tableSql(db, 'subscriptions')).toContain(`<= ${maxReminderDays}`)
    db.close()
  })

  it('0001 aborts on case-insensitive duplicate emails without changing data', () => {
    const db = openAt(['0000'])
    seedUser(db, 'u1', 'person@example.test')
    seedUser(db, 'u2', 'PERSON@example.test')
    const before = tableSql(db, 'users')
    expect(() => apply(db, migration('0001'))).toThrow(/case-insensitive duplicate values/)
    expect(db.prepare('SELECT COUNT(*) AS n FROM users').get()).toEqual({ n: 2 })
    expect(tableSql(db, 'users')).toBe(before)
    expect(tableSql(db, 'audit_events')).toBeUndefined()
    db.close()
  })

  it('0001 aborts on legacy subscription enum values without changing data', () => {
    const db = openAt(['0000'])
    seedUser(db, 'u1', 'person@example.test')
    const now = Date.now()
    db.prepare('INSERT INTO subscriptions (id, user_id, name, amount_minor, currency, billing_cycle, next_billing_date, status, reminder_days, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run('s1', 'u1', 'fake', 100, 'VND', 'ANNUAL', '2025-01-01', 'DELETED', 3, now, now)
    const before = tableSql(db, 'subscriptions')
    expect(() => apply(db, migration('0001'))).toThrow(/legacy subscription billing_cycle\/status values/)
    expect(db.prepare('SELECT COUNT(*) AS n FROM subscriptions').get()).toEqual({ n: 1 })
    expect(tableSql(db, 'subscriptions')).toBe(before)
    db.close()
  })

  it('0003 aborts on a warranty price without currency without changing data', () => {
    const db = new Database(':memory:')
    db.exec('CREATE TABLE warranties (id TEXT PRIMARY KEY, purchase_price_minor INTEGER, currency TEXT)')
    db.prepare('INSERT INTO warranties VALUES (?, ?, ?)').run('w1', 100, null)
    const before = tableSql(db, 'warranties')
    expect(() => apply(db, migration('0003'))).toThrow(/price_minor without currency/)
    expect(db.prepare('SELECT COUNT(*) AS n FROM warranties').get()).toEqual({ n: 1 })
    expect(tableSql(db, 'warranties')).toBe(before)
    db.close()
  })
})
