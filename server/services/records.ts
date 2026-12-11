import { and, desc, eq } from 'drizzle-orm'
import type { AuditEventDto } from '#shared/types/domain'
import { db } from '../database'
import { auditEvents, users } from '../database/schema'
import { fail, invalidField, unauthenticatedMessage } from '../utils/errors'
import { parseDecimalToMinorUnits } from '../utils/money'
import { getLocalDateTimeAt } from '../utils/timezone'

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
export type AuditAction = AuditEventDto['action']
export type EntityType = 'SUBSCRIPTION' | 'WARRANTY' | 'EXPENSE'


export function toMinor(amount: string, currency: string, path = 'amount'): bigint {
  try {
    return parseDecimalToMinorUnits(amount, currency)
  } catch (error) {
    return invalidField(path, error instanceof RangeError ? error.message : 'Invalid amount')
  }
}

export async function accountTimezone(userId: string): Promise<string> {
  const [row] = await db.select({ timezone: users.timezone }).from(users).where(eq(users.id, userId))
  return row?.timezone ?? fail(401, 'UNAUTHENTICATED', unauthenticatedMessage)
}

/** Escapes LIKE wildcards so a search for "50%" or "a_b" matches those characters literally. */
export const escapeLike = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`)

export function assertNotFuture(path: string, value: string | null | undefined, timezone: string, now: Date, message: string) {
  if (value && value > getLocalDateTimeAt(now, timezone)) invalidField(path, message)
}

export async function audit(tx: Tx, userId: string, entityType: EntityType, entityId: string, action: AuditAction, before: object | null, after: object | null, now: Date) {
  await tx.insert(auditEvents).values({
    userId,
    actorUserId: userId,
    entityType,
    entityId,
    action,
    beforeJson: before && JSON.stringify(before),
    afterJson: after && JSON.stringify(after),
    occurredAt: now,
  })
}

export async function getHistory(userId: string, entityType: EntityType, entityId: string): Promise<AuditEventDto[]> {
  const events = await db.select().from(auditEvents)
    .where(and(eq(auditEvents.userId, userId), eq(auditEvents.entityType, entityType), eq(auditEvents.entityId, entityId)))
    .orderBy(desc(auditEvents.occurredAt), desc(auditEvents.seq))
  return events.map((event) => ({
      id: event.id,
      action: event.action as AuditAction,
      actorIsOwner: event.actorUserId === userId,
      before: event.beforeJson ? JSON.parse(event.beforeJson) : null,
      after: event.afterJson ? JSON.parse(event.afterJson) : null,
      occurredAt: event.occurredAt.toISOString(),
    }))
}
