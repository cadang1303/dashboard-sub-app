import { deleteSubscription } from '../../../services/subscriptions'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: deleteSubscription(userId, getRouterParam(event, 'id')!) }
})
