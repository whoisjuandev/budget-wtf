import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import crypto from 'node:crypto'

export type SqlValue = string | number | null | bigint | Uint8Array

export type SqlRow = Record<string, unknown>

export interface DbDriver {
  run(sql: string, params?: SqlValue[]): Promise<{ changes?: number }>
  first<T = SqlRow>(sql: string, params?: SqlValue[]): Promise<T | undefined>
  all<T = SqlRow>(sql: string, params?: SqlValue[]): Promise<T[]>
}

let db: DatabaseSync | null = null

function getDb(): DatabaseSync {
  if (db) return db
  const dbPath = process.env.BUDGET_LOCAL_DB ?? join(process.cwd(), 'data', 'budget.db')

  mkdirSync(dirname(dbPath), { recursive: true })
  db = new DatabaseSync(dbPath)
  db.exec('PRAGMA journal_mode = WAL;')

  // Apply schema idempotently
  const schema = readFileSync(join(process.cwd(), 'db', 'schema.sql'), 'utf8')

  db.exec(schema)

  return db
}

export function randomId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`
}

export const localDb: DbDriver = {
  async run(sql, params = []) {
    const stmt = getDb().prepare(sql)
    const res = stmt.run(...params)

    return { changes: Number(res.changes) }
  },
  async first<T = SqlRow>(sql: string, params: SqlValue[] = []) {
    const stmt = getDb().prepare(sql)
    const row = stmt.get(...params) as SqlRow | undefined

    return (row ? { ...row } : undefined) as T | undefined
  },
  async all<T = SqlRow>(sql: string, params: SqlValue[] = []) {
    const stmt = getDb().prepare(sql)
    const rows = stmt.all(...params) as SqlRow[]

    return rows.map(r => ({ ...r })) as T[]
  }
}
