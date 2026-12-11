import { deleteWarranty } from '../../../services/warranties'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await deleteWarranty(userId, getRouterParam(event, 'id')!) }
})
