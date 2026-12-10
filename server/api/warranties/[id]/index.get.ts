import { getWarranty } from '../../../services/warranties'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: getWarranty(userId, getRouterParam(event, 'id')!) }
})
