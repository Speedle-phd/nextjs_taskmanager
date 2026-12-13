import { NextRequest, NextResponse } from 'next/server'
import {
   readSessionToken,
   SESSION_COOKIE,
   SESSION_REFRESH_AFTER_SECONDS,
   sessionCookieOptions,
   signSessionToken,
} from '../lib/session'

// Pages reachable without a session (logged-in visitors are sent home).
const PUBLIC_ROUTES = ['/login', '/signup', '/reset-password']
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

const isPublicRoute = (path: string) => PUBLIC_ROUTES.some((route) => path === route || path.startsWith(`${route}/`))

const toLogin = (req: NextRequest) => {
   const res = NextResponse.redirect(new URL('/login', req.url))
   res.cookies.delete(SESSION_COOKIE)
   return res
}

/** Verified flag of the session's user; null when the check itself failed. 'gone' = account no longer valid. */
const fetchVerified = async (token: string): Promise<boolean | null | 'gone'> => {
   // Calls this server directly, not through the public BASE_URL: from inside the container
   // that goes through the reverse proxy, which may refuse it (403) or be unreachable.
   const internalUrl = process.env.INTERNAL_URL ?? `http://127.0.0.1:${process.env.PORT ?? 3000}`
   try {
      const res = await fetch(`${internalUrl}/api/v1/user/verified`, {
         headers: { cookie: `${SESSION_COOKIE}=${token}` },
         cache: 'no-store',
      })
      if (res.status === 401) return 'gone'
      if (!res.ok) {
         console.error(`Failed to fetch verification status: HTTP ${res.status}`)
         return null
      }
      const { verified } = (await res.json()) as { verified: boolean }
      return verified
   } catch (error) {
      console.error('Failed to fetch verification status:', error)
      return null
   }
}

export async function middleware(req: NextRequest) {
   const { pathname: path } = req.nextUrl

   // API: authentication happens in each route. Here only CSRF: state-changing requests
   // must not come from another site (the cookie is SameSite=Lax as well).
   if (path.startsWith('/api/')) {
      if (!SAFE_METHODS.has(req.method) && req.headers.get('sec-fetch-site') === 'cross-site') {
         return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 })
      }
      return NextResponse.next()
   }

   const token = req.cookies.get(SESSION_COOKIE)?.value
   const session = await readSessionToken(token)

   if (isPublicRoute(path)) {
      return session ? NextResponse.redirect(new URL('/', req.url)) : NextResponse.next()
   }
   if (!session || !token) return toLogin(req)

   // Unverified users only get the home page, which explains how to verify.
   const verified = await fetchVerified(token)
   if (verified === 'gone') return toLogin(req)
   if (verified !== true && path !== '/') return NextResponse.redirect(new URL('/', req.url))

   const response = NextResponse.next()
   // Sliding session: re-issue the cookie at most once per SESSION_REFRESH_AFTER_SECONDS.
   if (Date.now() / 1000 - session.issuedAt > SESSION_REFRESH_AFTER_SECONDS) {
      response.cookies.set(SESSION_COOKIE, await signSessionToken(session.userId), sessionCookieOptions())
   }
   return response
}

// Routes the middleware should not run on
export const config = {
   matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.png$).*)'],
}
