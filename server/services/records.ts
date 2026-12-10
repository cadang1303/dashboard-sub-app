import { and, desc, eq, sql } from 'drizzle-orm'
import type { AuditEventDto } from '#shared/types/domain'
import { db } from '../database'
import { auditEvents, users } from '../database/schema'
import { fail, invalidField, unauthenticatedMessage } from '../utils/errors'
import { parseDecimalToMinorUnits } from '../utils/money'
import { getLocalDateTimeAt } from '../utils/timezone'

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
export type AuditAction = AuditEventDto['action']
export type EntityType = 'SUBSCRIPTION' | 'WARRANTY' | 'EXPENSE'

export const restoreWindowMs = 7 * 24 * 60 * 60 * 1000

export function toMinor(amount: string, currency: string, path = 'amount'): bigint {
  try {
    return parseDecimalToMinorUnits(amount, currency)
  } catch (error) {
    return invalidField(path, error instanceof RangeError ? error.message : 'Invalid amount')
  }
}

export function accountTimezone(userId: string): string {
  return db.select({ timezone: users.timezone }).from(users).where(eq(users.id, userId)).get()?.timezone
    ?? fail(401, 'UNAUTHENTICATED', unauthenticatedMessage)
}

export function assertNotFuture(path: string, value: string | null | undefined, timezone: string, now: Date, message: string) {
  if (value && value > getLocalDateTimeAt(now, timezone)) invalidField(path, message)
}

export function audit(tx: Tx, userId: string, entityType: EntityType, entityId: string, action: AuditAction, before: object | null, after: object | null, now: Date) {
  tx.insert(auditEvents).values({
    userId,
    actorUserId: userId,
    entityType,
    entityId,
    action,
    beforeJson: before && JSON.stringify(before),
    afterJson: after && JSON.stringify(after),
    occurredAt: now,
  }).run()
}

export function getHistory(userId: string, entityType: EntityType, entityId: string): AuditEventDto[] {
  return db.select().from(auditEvents)
    .where(and(eq(auditEvents.userId, userId), eq(auditEvents.entityType, entityType), eq(auditEvents.entityId, entityId)))
    .orderBy(desc(auditEvents.occurredAt), sql`rowid DESC`)
    .all()
    .map((event) => ({
      id: event.id,
      action: event.action as AuditAction,
      actorIsOwner: event.actorUserId === userId,
      before: event.beforeJson ? JSON.parse(event.beforeJson) : null,
      after: event.afterJson ? JSON.parse(event.afterJson) : null,
      occurredAt: event.occurredAt.toISOString(),
    }))
}
