import { createHash } from 'crypto'
import { SignJWT } from 'jose/jwt/sign'
import { jwtVerify } from 'jose/jwt/verify'

// Signed, expiring, purpose-bound tokens for email links (no extra table needed).
const ISSUER = 'task-manager'
const secretKey = () => new TextEncoder().encode(process.env.JWT_SECRET!)

type Purpose = 'verify-email' | 'reset-password'

const sign = (purpose: Purpose, userId: string, expiresIn: string, extra: Record<string, string> = {}) =>
   new SignJWT(extra)
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuer(ISSUER)
      .setAudience(purpose)
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime(expiresIn)
      .sign(secretKey())

const read = async (purpose: Purpose, token: string) => {
   try {
      const { payload } = await jwtVerify(token, secretKey(), {
         algorithms: ['HS256'],
         issuer: ISSUER,
         audience: purpose,
      })
      return typeof payload.sub === 'string' ? payload : null
   } catch {
      return null
   }
}

export const signVerifyEmailToken = (userId: string, email: string) =>
   sign('verify-email', userId, '24h', { email })

/** User id if the link is valid and was issued for the address the account still has. */
export const readVerifyEmailToken = async (token: string) => {
   const payload = await read('verify-email', token)
   return payload && typeof payload.email === 'string' ? { userId: payload.sub!, email: payload.email } : null
}

// A reset link is bound to the current password hash, so it stops working once the password changes (single use).
export const passwordFingerprint = (passwordHash: string | null) =>
   createHash('sha256').update(passwordHash ?? 'no-password').digest('base64url').slice(0, 22)

export const signResetPasswordToken = (userId: string, passwordHash: string | null) =>
   sign('reset-password', userId, '30m', { pwf: passwordFingerprint(passwordHash) })

export const readResetPasswordToken = async (token: string) => {
   const payload = await read('reset-password', token)
   return payload && typeof payload.pwf === 'string' ? { userId: payload.sub!, fingerprint: payload.pwf } : null
}
