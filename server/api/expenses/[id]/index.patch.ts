import { expensePatchSchema } from '#shared/schemas/expenses'
import { updateExpense } from '../../../services/expenses'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  const patch = await readValidatedJson(event, expensePatchSchema)
  return { data: await updateExpense(userId, getRouterParam(event, 'id')!, patch) }
})
