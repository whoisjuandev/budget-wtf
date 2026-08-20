/**
 * Apply db/schema.sql.
 * - With Cloudflare D1 credentials -> posts the statements to D1's HTTP API.
 * - Otherwise -> applies to the local node:sqlite file (data/budget.db).
 */
import { readFileSync, mkdirSync } from 'node:fs'

const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8')

const statements = schema
  .split(';')
  .map(s => s.trim())
  .filter(Boolean)

const hasD1 = process.env.CLOUDFLARE_ACCOUNT_ID && process.env.D1_DATABASE_ID && process.env.CLOUDFLARE_API_TOKEN

if (hasD1) {
  const url = `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/d1/database/${process.env.D1_DATABASE_ID}/query`

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(statements.map(sql => ({ sql, params: [] })))
  })

  const data = await res.json()

  if (!res.ok || !data.success) {
    console.error('D1 migration failed:', JSON.stringify(data, null, 2))
    process.exit(1)
  }

  console.log(`Applied ${statements.length} statement(s) to Cloudflare D1.`)
} else {
  const { DatabaseSync } = await import('node:sqlite')

  mkdirSync('data', { recursive: true })
  const db = new DatabaseSync('data/budget.db')

  db.exec(schema)
  console.log('Applied schema to local data/budget.db')
}
