import { getWarrantyHistory } from '../../../services/warranties'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await getWarrantyHistory(userId, getRouterParam(event, 'id')!) }
})
