import { subscriptionListQuerySchema } from '#shared/schemas/subscriptions'
import { listSubscriptions } from '../../services/subscriptions'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return await listSubscriptions(userId, readValidatedQuery(event, subscriptionListQuerySchema))
})
