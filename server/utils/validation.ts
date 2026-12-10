import type { H3Event } from 'h3'
import type { z } from 'zod'
import { fail, validationMessage } from './errors'

function parseOrThrow<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input)
  if (!result.success) {
    fail(400, 'VALIDATION_ERROR', validationMessage, result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })))
  }
  return result.data
}

export async function readValidatedJson<T extends z.ZodType>(event: H3Event, schema: T): Promise<z.output<T>> {
  return parseOrThrow(schema, await readBody(event))
}

export function readValidatedQuery<T extends z.ZodType>(event: H3Event, schema: T): z.output<T> {
  return parseOrThrow(schema, getQuery(event))
}
