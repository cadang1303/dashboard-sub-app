import { accountPatchSchema } from '#shared/schemas/account'
import { updateAccount } from '../../services/account'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await updateAccount(userId, await readValidatedJson(event, accountPatchSchema)) }
})
