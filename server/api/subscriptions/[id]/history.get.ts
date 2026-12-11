import { getSubscriptionHistory } from '../../../services/subscriptions'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await getSubscriptionHistory(userId, getRouterParam(event, 'id')!) }
})
