import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Same `#shared` alias Nuxt/Nitro provide, so services and tests import shared code one way.
export default defineConfig({
  resolve: { alias: { '#shared': fileURLToPath(new URL('./shared', import.meta.url)) } },
})
