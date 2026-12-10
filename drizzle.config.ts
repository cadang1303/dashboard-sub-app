import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'
import { defaultDatabasePath } from './shared/constants'

export default defineConfig({
  dialect: 'sqlite',
  schema: './server/database/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_PATH || defaultDatabasePath,
  },
  strict: true,
  verbose: true,
})
