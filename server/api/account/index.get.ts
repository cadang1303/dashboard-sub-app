import { getAccount } from '../../services/account'

export default defineEventHandler(async (event) => ({ data: getAccount(await requireUserId(event)) }))
