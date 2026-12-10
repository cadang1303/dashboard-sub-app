import { getExpenseHistory } from '../../../services/expenses'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: getExpenseHistory(userId, getRouterParam(event, 'id')!) }
})
