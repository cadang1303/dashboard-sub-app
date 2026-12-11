import { waitUntil } from '@vercel/functions'
import { defineNitroPlugin } from 'nitropack/runtime'

// Nitro's Vercel preset leaves event.waitUntil without a platform hook, so background mail could be cut off after the reply.
export default defineNitroPlugin((nitro) => {
  nitro.hooks.hook('request', (event) => {
    if (process.env.VERCEL && !event.context.waitUntil) event.context.waitUntil = waitUntil
  })
})
