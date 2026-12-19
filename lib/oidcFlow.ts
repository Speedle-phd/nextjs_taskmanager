import { SignJWT } from 'jose/jwt/sign'
import { jwtVerify } from 'jose/jwt/verify'

// A started Pocket ID login, kept in a signed cookie until the callback runs.
// Own issuer and audience: never valid as a session or email token, and the other way round.
export const OIDC_FLOW_COOKIE = 'task_manager_oidc'
const OIDC_FLOW_MAX_AGE = 60 * 10 // 10 minutes
const ISSUER = 'task-manager-oidc'
const AUDIENCE = 'oidc-flow'

const secretKey = () => new TextEncoder().encode(process.env.JWT_SECRET!)

export type OidcFlowMode = { mode: 'login' } | { mode: 'connect'; userId: string }
export type OidcFlow = { verifier: string; state: string; nonce: string } & OidcFlowMode

export const oidcFlowCookieOptions = () => ({
   httpOnly: true,
   secure: (process.env.BASE_URL ?? '').startsWith('https://'),
   // Lax, not Strict: the callback is a navigation coming from the Pocket ID site.
   sameSite: 'lax' as const,
   path: '/api/v1/auth/oidc',
   maxAge: OIDC_FLOW_MAX_AGE,
})

export const signOidcFlow = (flow: OidcFlow) => {
   const { verifier, state, nonce, mode } = flow
   const jwt = new SignJWT({ verifier, state, nonce, mode })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime(`${OIDC_FLOW_MAX_AGE}s`)
   if (flow.mode === 'connect') jwt.setSubject(flow.userId)
   return jwt.sign(secretKey())
}

/** The started login, or null for a missing, expired, changed or foreign token. */
export const readOidcFlow = async (token: string | undefined): Promise<OidcFlow | null> => {
   if (!token) return null
   try {
      const { payload } = await jwtVerify(token, secretKey(), {
         algorithms: ['HS256'],
         issuer: ISSUER,
         audience: AUDIENCE,
      })
      const { verifier, state, nonce, mode, sub } = payload
      if (typeof verifier !== 'string' || typeof state !== 'string' || typeof nonce !== 'string') return null
      if (mode === 'login') return { verifier, state, nonce, mode }
      if (mode === 'connect' && sub) return { verifier, state, nonce, mode, userId: sub }
      return null
   } catch {
      return null
   }
}
