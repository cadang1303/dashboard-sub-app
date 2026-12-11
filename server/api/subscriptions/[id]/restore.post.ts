import { restoreSubscription } from '../../../services/subscriptions'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await restoreSubscription(userId, getRouterParam(event, 'id')!) }
})
