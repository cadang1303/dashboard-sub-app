import { restoreWarranty } from '../../../services/warranties'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: restoreWarranty(userId, getRouterParam(event, 'id')!) }
})
