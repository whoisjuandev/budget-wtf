import { redirect } from 'next/navigation'

import { hasSession } from '@/lib/auth'
import UnlockView from '@/views/unlock'

interface Props {
  searchParams: Promise<{ next?: string | string[] }>
}

export default async function UnlockPage({ searchParams }: Props) {
  const sp = await searchParams
  const next = Array.isArray(sp.next) ? sp.next[0] : sp.next

  const authed = await hasSession()

  if (authed) redirect(typeof next === 'string' && next.startsWith('/') && next !== '/unlock' ? next : '/dashboard')

  return <UnlockView next={typeof next === 'string' && next.startsWith('/') ? next : '/dashboard'} />
}
