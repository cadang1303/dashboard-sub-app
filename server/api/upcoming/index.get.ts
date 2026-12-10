import { getUpcoming } from '../../services/upcoming'

export default defineEventHandler(async (event) => ({ data: await getUpcoming(await requireUserId(event)) }))
