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

export async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  const [row] = await db.select().from(users).where(sql`lower(${users.email}) = lower(${email})`)
  return row
}

export async function findUserById(id: string): Promise<UserRow | undefined> {
  const [row] = await db.select().from(users).where(eq(users.id, id))
  return row
}

/** Returns null when the email is already registered (case-insensitive). */
export async function createUser(email: string, passwordHash: string): Promise<PublicUser | null> {
  // ON CONFLICT on the lower(email) unique index: no row back means the email is taken.
  const [row] = await db.insert(users).values({ email, passwordHash }).onConflictDoNothing().returning()
  return row ? toPublicUser(row) : null
}
