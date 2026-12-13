import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import {
   passwordFingerprint,
   readResetPasswordToken,
   readVerifyEmailToken,
   signResetPasswordToken,
   signVerifyEmailToken,
} from './authTokens'
import { signSessionToken } from './session'

// Test-only secret, set before any token is signed (the helpers read it lazily).
process.env.JWT_SECRET = 'test-secret-only-for-tests'
process.env.JWT_EXPIRATION_TIME = '1h'

const USER = '0b6a8f2e-5d1c-4f2a-9a57-2f0c3b9e1d44'

afterEach(() => mock.timers.reset())
const setNow = (iso: string) => mock.timers.setTime(new Date(iso).getTime())

describe('email verification token', () => {
   it('round-trips user id and address', async () => {
      const token = await signVerifyEmailToken(USER, 'a@example.com')
      assert.deepEqual(await readVerifyEmailToken(token), { userId: USER, email: 'a@example.com' })
   })

   it('rejects a tampered token', async () => {
      const token = await signVerifyEmailToken(USER, 'a@example.com')
      const [h, p, s] = token.split('.')
      const tampered = `${h}.${p.slice(0, -2)}xx.${s}`
      assert.equal(await readVerifyEmailToken(tampered), null)
   })

   it('expires after 24 hours', async () => {
      mock.timers.enable({ apis: ['Date'], now: new Date('2026-01-01T00:00:00Z') })
      const token = await signVerifyEmailToken(USER, 'a@example.com')
      setNow('2026-01-02T00:00:01Z')
      assert.equal(await readVerifyEmailToken(token), null)
   })

   it('does not accept tokens made for another purpose', async () => {
      assert.equal(await readVerifyEmailToken(await signResetPasswordToken(USER, 'hash')), null)
      assert.equal(await readVerifyEmailToken(await signSessionToken(USER)), null)
   })
})

describe('password reset token', () => {
   it('is bound to the current password hash', async () => {
      const token = await signResetPasswordToken(USER, '$2b$10$old')
      const claims = await readResetPasswordToken(token)
      assert.equal(claims?.userId, USER)
      assert.equal(claims?.fingerprint, passwordFingerprint('$2b$10$old'))
      // After the password changes the fingerprint no longer matches, so the link is used up.
      assert.notEqual(claims?.fingerprint, passwordFingerprint('$2b$10$new'))
   })

   it('expires after 30 minutes', async () => {
      mock.timers.enable({ apis: ['Date'], now: new Date('2026-01-01T00:00:00Z') })
      const token = await signResetPasswordToken(USER, 'hash')
      setNow('2026-01-01T00:29:00Z')
      assert.notEqual(await readResetPasswordToken(token), null)
      setNow('2026-01-01T00:30:01Z')
      assert.equal(await readResetPasswordToken(token), null)
   })

   it('does not accept a verification token', async () => {
      assert.equal(await readResetPasswordToken(await signVerifyEmailToken(USER, 'a@example.com')), null)
   })
})
