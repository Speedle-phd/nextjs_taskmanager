import { SignJWT } from 'jose/jwt/sign'
import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { signResetPasswordToken, signVerifyEmailToken } from './authTokens'
import { readSessionToken, sessionCookieOptions, signSessionToken } from './session'

// Test-only secret, set before any token is signed (the helpers read it lazily).
process.env.JWT_SECRET = 'test-secret-only-for-tests'
process.env.JWT_EXPIRATION_TIME = '1h'

const USER = '0b6a8f2e-5d1c-4f2a-9a57-2f0c3b9e1d44'

const originalBaseUrl = process.env.BASE_URL
afterEach(() => {
   process.env.BASE_URL = originalBaseUrl
})

describe('readSessionToken', () => {
   it('accepts a session token', async () => {
      const session = await readSessionToken(await signSessionToken(USER))
      assert.equal(session?.userId, USER)
   })

   it('rejects missing and malformed tokens instead of throwing', async () => {
      assert.equal(await readSessionToken(undefined), null)
      assert.equal(await readSessionToken('not-a-jwt'), null)
   })

   it('rejects a token signed with another secret', async () => {
      const foreign = await new SignJWT({ userId: USER })
         .setProtectedHeader({ alg: 'HS256' })
         .setExpirationTime('1h')
         .sign(new TextEncoder().encode('some-other-secret'))
      assert.equal(await readSessionToken(foreign), null)
   })

   it('rejects an unsigned (alg: none) token', async () => {
      const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
      const unsigned = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ userId: USER, exp: 4102444800 })}.`
      assert.equal(await readSessionToken(unsigned), null)
   })

   it('never accepts email-link tokens as a session', async () => {
      assert.equal(await readSessionToken(await signVerifyEmailToken(USER, 'a@example.com')), null)
      assert.equal(await readSessionToken(await signResetPasswordToken(USER, 'hash')), null)
   })
})

describe('sessionCookieOptions', () => {
   it('is HttpOnly and SameSite=Lax', () => {
      const { httpOnly, sameSite, path } = sessionCookieOptions()
      assert.deepEqual({ httpOnly, sameSite, path }, { httpOnly: true, sameSite: 'lax', path: '/' })
   })

   it('is Secure exactly when the app is served over https', () => {
      process.env.BASE_URL = 'https://tasks.example.com'
      assert.equal(sessionCookieOptions().secure, true)
      process.env.BASE_URL = 'http://localhost:3001'
      assert.equal(sessionCookieOptions().secure, false)
   })
})
