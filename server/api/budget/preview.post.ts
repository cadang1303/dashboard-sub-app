import { budgetPreviewSchema } from '#shared/schemas/account'
import { previewBudget } from '../../services/budget'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await previewBudget(userId, await readValidatedJson(event, budgetPreviewSchema)) }
})
