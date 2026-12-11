import { subscriptionPatchSchema } from '#shared/schemas/subscriptions'
import { updateSubscription } from '../../../services/subscriptions'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  const patch = await readValidatedJson(event, subscriptionPatchSchema)
  return { data: await updateSubscription(userId, getRouterParam(event, 'id')!, patch) }
})
