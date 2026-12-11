import { expenseCreateSchema } from '#shared/schemas/expenses'
import { createExpense } from '../../services/expenses'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  const data = await createExpense(userId, await readValidatedJson(event, expenseCreateSchema))
  setResponseStatus(event, 201)
  return { data }
})
