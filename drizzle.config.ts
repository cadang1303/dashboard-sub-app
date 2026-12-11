import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: './server/database/schema.ts',
  out: './drizzle',
  // Migrations use Neon's direct (unpooled) endpoint when given; locally one URL serves both.
  dbCredentials: {
    get url() {
      const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
      if (!url) throw new Error('DATABASE_URL or DATABASE_URL_UNPOOLED is not set')
      return url
    },
  },
  strict: true,
  verbose: true,
})
