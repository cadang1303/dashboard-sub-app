import { warrantyListQuerySchema } from '#shared/schemas/warranties'
import { listWarranties } from '../../services/warranties'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return await listWarranties(userId, readValidatedQuery(event, warrantyListQuerySchema))
})
