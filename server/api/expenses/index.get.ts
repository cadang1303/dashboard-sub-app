import { expenseListQuerySchema } from '#shared/schemas/expenses'
import { listExpenses } from '../../services/expenses'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return await listExpenses(userId, readValidatedQuery(event, expenseListQuerySchema))
})
