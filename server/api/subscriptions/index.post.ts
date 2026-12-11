import { subscriptionCreateSchema } from '#shared/schemas/subscriptions'
import { createSubscription } from '../../services/subscriptions'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  const data = await createSubscription(userId, await readValidatedJson(event, subscriptionCreateSchema))
  setResponseStatus(event, 201)
  return { data }
})
