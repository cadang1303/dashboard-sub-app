import { subscriptionRenewSchema } from '#shared/schemas/subscriptions'
import { renewSubscription } from '../../../services/subscriptions'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  const { renewedAt } = await readValidatedJson(event, subscriptionRenewSchema)
  return { data: await renewSubscription(userId, getRouterParam(event, 'id')!, renewedAt) }
})
