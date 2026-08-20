'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { checkPassphrase, setSessionCookie, clearSessionCookie } from '@/lib/auth'

export type AuthResult = { ok: true } | { ok: false; error: string }

export async function login(_prevState: AuthResult | null, formData: FormData): Promise<AuthResult> {
  const passphrase = String(formData.get('passphrase') ?? '')

  if (checkPassphrase(passphrase)) {
    await setSessionCookie()
    revalidatePath('/', 'layout')

    return { ok: true }
  }

  return { ok: false, error: 'La frase de acceso es incorrecta. Probá de nuevo.' }
}

export async function logout(): Promise<void> {
  await clearSessionCookie()
  revalidatePath('/', 'layout')
  redirect('/unlock')
}
