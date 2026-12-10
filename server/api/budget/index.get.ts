import { getBudgetSummary } from '../../services/budget'

export default defineEventHandler(async (event) => ({ data: await getBudgetSummary(await requireUserId(event)) }))
