import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, createSessionToken, verifySessionToken } from './session'

export async function setSessionCookie(): Promise<void> {
  const token = await createSessionToken()
  const store = await cookies()

  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS
  })
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies()

  store.delete(SESSION_COOKIE)
}

export async function hasSession(): Promise<boolean> {
  const store = await cookies()

  return verifySessionToken(store.get(SESSION_COOKIE)?.value)
}

/** Timing-safe comparison against BUDGET_PASSPHRASE. */
export function checkPassphrase(input: string): boolean {
  const expected = process.env.BUDGET_PASSPHRASE

  if (!expected || !input || input.length !== expected.length) return false

  let diff = 0

  for (let i = 0; i < input.length; i++) diff |= input.charCodeAt(i) ^ expected.charCodeAt(i)

  return diff === 0
}

/** Guard for protected server actions/pages; redirects to unlock when not authed. */
export async function requireSession(): Promise<void> {
  if (!(await hasSession())) redirect('/unlock')
}
