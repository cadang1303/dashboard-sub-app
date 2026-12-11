import { warrantyCreateSchema } from '#shared/schemas/warranties'
import { createWarranty } from '../../services/warranties'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  const data = await createWarranty(userId, await readValidatedJson(event, warrantyCreateSchema))
  setResponseStatus(event, 201)
  return { data }
})
