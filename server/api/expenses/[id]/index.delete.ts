import { deleteExpense } from '../../../services/expenses'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await deleteExpense(userId, getRouterParam(event, 'id')!) }
})
