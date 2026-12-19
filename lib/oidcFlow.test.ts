import { SignJWT } from 'jose/jwt/sign'
import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import {
   readResetPasswordToken,
   readVerifyEmailToken,
   signResetPasswordToken,
   signVerifyEmailToken,
} from './authTokens'
import { oidcFlowCookieOptions, readOidcFlow, signOidcFlow, type OidcFlow } from './oidcFlow'
import { readSessionToken, signSessionToken } from './session'

// Test-only secret, set before any token is signed (the helpers read it lazily).
process.env.JWT_SECRET = 'test-secret-only-for-tests'
process.env.JWT_EXPIRATION_TIME = '1h'

const USER = '0b6a8f2e-5d1c-4f2a-9a57-2f0c3b9e1d44'
const LOGIN: OidcFlow = { verifier: 'v', state: 's', nonce: 'n', mode: 'login' }
const CONNECT: OidcFlow = { verifier: 'v', state: 's', nonce: 'n', mode: 'connect', userId: USER }

const originalBaseUrl = process.env.BASE_URL
afterEach(() => {
   mock.timers.reset()
   if (originalBaseUrl === undefined) delete process.env.BASE_URL
   else process.env.BASE_URL = originalBaseUrl
})

describe('login cookie', () => {
   it('round-trips both modes', async () => {
      assert.deepEqual(await readOidcFlow(await signOidcFlow(LOGIN)), LOGIN)
      assert.deepEqual(await readOidcFlow(await signOidcFlow(CONNECT)), CONNECT)
   })

   it('rejects missing, malformed and changed cookies', async () => {
      assert.equal(await readOidcFlow(undefined), null)
      assert.equal(await readOidcFlow('not-a-jwt'), null)
      const [header, , signature] = (await signOidcFlow(CONNECT)).split('.')
      const otherPayload = (await signOidcFlow({ ...CONNECT, userId: 'someone-else' })).split('.')[1]
      assert.equal(await readOidcFlow(`${header}.${otherPayload}.${signature}`), null)
   })

   it('expires after 10 minutes', async () => {
      mock.timers.enable({ apis: ['Date'], now: new Date('2026-01-01T00:00:00Z') })
      const token = await signOidcFlow(LOGIN)
      mock.timers.setTime(new Date('2026-01-01T00:09:59Z').getTime())
      assert.notEqual(await readOidcFlow(token), null)
      mock.timers.setTime(new Date('2026-01-01T00:10:01Z').getTime())
      assert.equal(await readOidcFlow(token), null)
   })

   it('rejects a connect cookie without a user', async () => {
      const token = await new SignJWT({ verifier: 'v', state: 's', nonce: 'n', mode: 'connect' })
         .setProtectedHeader({ alg: 'HS256' })
         .setIssuer('task-manager-oidc')
         .setAudience('oidc-flow')
         .setExpirationTime('10m')
         .sign(new TextEncoder().encode(process.env.JWT_SECRET))
      assert.equal(await readOidcFlow(token), null)
   })

   it('is never accepted as a session or email token', async () => {
      for (const flow of [LOGIN, CONNECT]) {
         const token = await signOidcFlow(flow)
         assert.equal(await readSessionToken(token), null)
         assert.equal(await readVerifyEmailToken(token), null)
         assert.equal(await readResetPasswordToken(token), null)
      }
   })

   it('does not accept a session or email token', async () => {
      assert.equal(await readOidcFlow(await signSessionToken(USER)), null)
      assert.equal(await readOidcFlow(await signVerifyEmailToken(USER, 'a@example.com')), null)
      assert.equal(await readOidcFlow(await signResetPasswordToken(USER, 'hash')), null)
   })

   it('is HttpOnly, SameSite=Lax, short-lived and Secure exactly on https', () => {
      process.env.BASE_URL = 'https://tasks.example.com'
      assert.deepEqual(oidcFlowCookieOptions(), {
         httpOnly: true,
         secure: true,
         sameSite: 'lax',
         path: '/api/v1/auth/oidc',
         maxAge: 600,
      })
      process.env.BASE_URL = 'http://localhost:3001'
      assert.equal(oidcFlowCookieOptions().secure, false)
   })
})
