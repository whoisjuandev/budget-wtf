import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

import { SESSION_COOKIE, verifySessionToken } from '@/lib/session'

/** Routes that require a valid session. */
const PROTECTED_PREFIXES = ['/dashboard', '/debts', '/summary']

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isProtected = PROTECTED_PREFIXES.some(p => pathname === p || pathname.startsWith(`${p}/`))

  if (isProtected) {
    const token = request.cookies.get(SESSION_COOKIE)?.value
    const ok = await verifySessionToken(token)

    if (!ok) {
      const url = request.nextUrl.clone()

      url.pathname = '/unlock'
      url.searchParams.set('next', pathname)

      return NextResponse.redirect(url)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/debts/:path*', '/summary/:path*']
}
