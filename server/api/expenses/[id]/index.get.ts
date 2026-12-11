import { getExpense } from '../../../services/expenses'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await getExpense(userId, getRouterParam(event, 'id')!) }
})
