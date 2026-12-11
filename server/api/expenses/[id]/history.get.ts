import { getExpenseHistory } from '../../../services/expenses'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await getExpenseHistory(userId, getRouterParam(event, 'id')!) }
})
