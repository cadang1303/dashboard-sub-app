import { getWarranty } from '../../../services/warranties'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await getWarranty(userId, getRouterParam(event, 'id')!) }
})
