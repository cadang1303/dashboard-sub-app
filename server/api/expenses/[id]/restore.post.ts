import { restoreExpense } from '../../../services/expenses'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await restoreExpense(userId, getRouterParam(event, 'id')!) }
})
