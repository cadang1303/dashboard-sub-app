import { warrantyPatchSchema } from '#shared/schemas/warranties'
import { updateWarranty } from '../../../services/warranties'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  const patch = await readValidatedJson(event, warrantyPatchSchema)
  return { data: updateWarranty(userId, getRouterParam(event, 'id')!, patch) }
})
