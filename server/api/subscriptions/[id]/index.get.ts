import { getSubscription } from '../../../services/subscriptions'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await getSubscription(userId, getRouterParam(event, 'id')!) }
})
