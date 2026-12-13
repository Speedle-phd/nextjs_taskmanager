import { SignJWT } from 'jose/jwt/sign'
import { jwtVerify } from 'jose/jwt/verify'
import { cookies } from 'next/headers'

// Session = HS256 JWT in an HttpOnly cookie. Used by the middleware (edge) and by route handlers / pages.
export const SESSION_COOKIE = 'task_manager_token'
const SESSION_MAX_AGE = 60 * 60 * 24 * 2 // 2 days
// The middleware re-issues the cookie once the token is this old (sliding session without a write per request).
export const SESSION_REFRESH_AFTER_SECONDS = 60 * 60

const secretKey = () => new TextEncoder().encode(process.env.JWT_SECRET!)

export const sessionCookieOptions = () => ({
   httpOnly: true,
   // Secure whenever the app is served over https; plain http://localhost keeps working in development.
   secure: (process.env.BASE_URL ?? '').startsWith('https://'),
   sameSite: 'lax' as const,
   path: '/',
   maxAge: SESSION_MAX_AGE,
})

export const signSessionToken = (userId: string) =>
   new SignJWT({ userId })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(process.env.JWT_EXPIRATION_TIME || '24h')
      .sign(secretKey())

/** Verified session payload, or null for a missing, expired, tampered or non-session token. */
export const readSessionToken = async (token: string | undefined) => {
   if (!token) return null
   try {
      const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] })
      // Email/reset tokens carry an audience and no userId: never accept them as a session.
      if (typeof payload.userId !== 'string' || payload.aud !== undefined) return null
      return { userId: payload.userId, issuedAt: payload.iat ?? 0 }
   } catch {
      return null
   }
}

/** Starts a session for the user (route handlers and server actions only). */
export const startSession = async (userId: string) => {
   const cookieStore = await cookies()
   cookieStore.set(SESSION_COOKIE, await signSessionToken(userId), sessionCookieOptions())
}

export const endSession = async () => {
   const cookieStore = await cookies()
   cookieStore.delete(SESSION_COOKIE)
}

/** The logged-in user's id, or null. Use in route handlers and server components. */
export const getSessionUserId = async () => {
   const cookieStore = await cookies()
   const session = await readSessionToken(cookieStore.get(SESSION_COOKIE)?.value)
   return session?.userId ?? null
}
