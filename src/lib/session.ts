/**
 * Session token core (edge-safe: uses Web Crypto + btoa/atob, no next/headers).
 * A session is a signed httpOnly cookie: base64url(payload).base64url(HMAC-SHA256).
 */

export const SESSION_COOKIE = 'budget_session'
const MAX_AGE_DAYS = 30

function secret(): string {
  const s = process.env.BUDGET_SESSION_SECRET

  if (!s) throw new Error('BUDGET_SESSION_SECRET is not set')

  return s
}

function bytesToB64url(bytes: Uint8Array): string {
  let bin = ''

  for (const b of bytes) bin += String.fromCharCode(b)

  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64urlToBytes(str: string): Uint8Array {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64)
  const out = new Uint8Array(bin.length)

  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)

  return out
}

export const SESSION_MAX_AGE_SECONDS = MAX_AGE_DAYS * 86400

async function sign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret()),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )

  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))

  return bytesToB64url(new Uint8Array(sig))
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0

  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)

  return diff === 0
}

export async function createSessionToken(): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS
  const payload = bytesToB64url(new TextEncoder().encode(JSON.stringify({ exp })))
  const sig = await sign(payload)

  return `${payload}.${sig}`
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false

  const [payload, sig] = token.split('.')

  if (!payload || !sig) return false

  const expected = await sign(payload)

  if (!timingSafeEqual(sig, expected)) return false

  try {
    const json = new TextDecoder().decode(b64urlToBytes(payload))
    const data = JSON.parse(json) as { exp?: number }

    return typeof data.exp === 'number' && Date.now() / 1000 < data.exp
  } catch {
    return false
  }
}
