import { restoreSubscription } from '../../../services/subscriptions'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: restoreSubscription(userId, getRouterParam(event, 'id')!) }
})
