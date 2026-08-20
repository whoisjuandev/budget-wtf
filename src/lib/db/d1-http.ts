import type { DbDriver, SqlValue } from './sqlite-local'

export type D1Row = Record<string, unknown>

interface D1QueryResponse {
  success: boolean
  errors: Array<{ message: string }>
  result?: Array<{
    results?: D1Row[]
    success: boolean
    meta?: { changes?: number }
  }>
}

function endpoint(): string {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
  const databaseId = process.env.D1_DATABASE_ID

  if (!accountId || !databaseId) {
    throw new Error('D1 driver requires CLOUDFLARE_ACCOUNT_ID and D1_DATABASE_ID')
  }

  return `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`
}

async function exec(sql: string, params: SqlValue[]): Promise<D1Row[]> {
  const token = process.env.CLOUDFLARE_API_TOKEN

  if (!token) throw new Error('D1 driver requires CLOUDFLARE_API_TOKEN')

  const body = {
    sql,
    params: params.map(p => (typeof p === 'bigint' ? p.toString() : p))
  }

  const res = await fetch(endpoint(), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  })

  if (!res.ok) {
    throw new Error(`D1 request failed: ${res.status} ${await res.text()}`)
  }

  const data = (await res.json()) as D1QueryResponse

  if (!data.success || !data.result || data.result.length === 0) {
    const msg = data.errors?.map(e => e.message).join('; ') || 'unknown D1 error'

    throw new Error(`D1 error: ${msg}`)
  }

  return data.result[0].results ?? []
}

export const d1Db: DbDriver = {
  async run(sql: string, params: SqlValue[] = []) {
    await exec(sql, params)

    return { changes: undefined }
  },
  async first<T = D1Row>(sql: string, params: SqlValue[] = []) {
    const rows = await exec(sql, params)

    return (rows[0] ? { ...rows[0] } : undefined) as T | undefined
  },
  async all<T = D1Row>(sql: string, params: SqlValue[] = []) {
    const rows = await exec(sql, params)

    return rows.map(r => ({ ...r })) as T[]
  }
}
