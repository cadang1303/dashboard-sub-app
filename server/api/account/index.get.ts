import { getAccount } from '../../services/account'

export default defineEventHandler(async (event) => ({ data: await getAccount(await requireUserId(event)) }))
