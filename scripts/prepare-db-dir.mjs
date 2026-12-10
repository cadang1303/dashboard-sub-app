import 'dotenv/config'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

// drizzle-kit cannot open SQLite in a missing folder; mirror server/database/index.ts.
mkdirSync(dirname(resolve(process.env.DATABASE_PATH || '.data/myrenewals.db')), { recursive: true })
