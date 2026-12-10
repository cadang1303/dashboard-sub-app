import { getDashboardSummary } from '../../services/dashboard'

export default defineEventHandler(async (event) => ({ data: await getDashboardSummary(await requireUserId(event)) }))
