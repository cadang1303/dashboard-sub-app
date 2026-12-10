import { eq, sql } from 'drizzle-orm'
import { db } from '../database'
import { users } from '../database/schema'

type UserRow = typeof users.$inferSelect

export interface PublicUser {
  id: string
  email: string
  timezone: string
  defaultCurrency: string
  emailVerified: boolean
}

// Whitelist fields so passwordHash can never leak through a spread.
export function toPublicUser({ id, email, timezone, defaultCurrency, emailVerifiedAt }: UserRow): PublicUser {
  return { id, email, timezone, defaultCurrency, emailVerified: !!emailVerifiedAt }
}

export function findUserByEmail(email: string): UserRow | undefined {
  return db.select().from(users).where(sql`${users.email} = ${email} COLLATE NOCASE`).get()
}

export function findUserById(id: string): UserRow | undefined {
  return db.select().from(users).where(eq(users.id, id)).get()
}

/** Returns null when the email is already registered (case-insensitive). */
export function createUser(email: string, passwordHash: string): PublicUser | null {
  try {
    return toPublicUser(db.insert(users).values({ email, passwordHash }).returning().get())
  } catch (error) {
    const code = ((error as { cause?: { code?: string } }).cause ?? error as { code?: string }).code
    if (code === 'SQLITE_CONSTRAINT_UNIQUE') return null
    throw error
  }
}
