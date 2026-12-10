import { getSubscription } from '../../../services/subscriptions'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: getSubscription(userId, getRouterParam(event, 'id')!) }
})
