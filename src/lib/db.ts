import type { DbDriver, SqlValue } from './db/sqlite-local'
import { d1Db } from './db/d1-http'
import { localDb } from './db/sqlite-local'

export type { DbDriver, SqlValue }

/**
 * Selects the active database driver.
 * - If D1 credentials are present -> Cloudflare D1 over its HTTP JSON API.
 * - Otherwise -> a local node:sqlite file (data/budget.db), auto-migrated from db/schema.sql.
 * This lets the app run instantly for local dev without Cloudflare credentials.
 */
export function getDb(): DbDriver {
  const d1Configured = Boolean(
    process.env.CLOUDFLARE_ACCOUNT_ID && process.env.D1_DATABASE_ID && process.env.CLOUDFLARE_API_TOKEN
  )

  return d1Configured ? d1Db : localDb
}
