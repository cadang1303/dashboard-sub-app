import { listReminders } from '../../services/reminders'

export default defineEventHandler(async (event) => {
  const userId = await requireUserId(event)
  return { data: await listReminders(userId) }
})
