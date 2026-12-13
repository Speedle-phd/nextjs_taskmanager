import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { clientIp, rateLimit } from './rateLimit'

describe('rateLimit', () => {
   it('allows exactly `limit` attempts per window, then blocks', () => {
      const key = `test:${Math.random()}`
      const now = 1_000_000
      const results = Array.from({ length: 4 }, () => rateLimit(key, 3, 60_000, now))
      assert.deepEqual(results, [true, true, true, false])
   })

   it('starts counting again after the window', () => {
      const key = `test:${Math.random()}`
      for (let i = 0; i < 3; i++) rateLimit(key, 3, 60_000, 0)
      assert.equal(rateLimit(key, 3, 60_000, 59_999), false)
      assert.equal(rateLimit(key, 3, 60_000, 60_000), true)
   })

   it('keeps keys apart', () => {
      const a = `test:a:${Math.random()}`
      const b = `test:b:${Math.random()}`
      rateLimit(a, 1, 60_000, 0)
      assert.equal(rateLimit(a, 1, 60_000, 1), false)
      assert.equal(rateLimit(b, 1, 60_000, 1), true)
   })
})

describe('clientIp', () => {
   it('takes the first x-forwarded-for address', () => {
      const req = new Request('http://x', { headers: { 'x-forwarded-for': '203.0.113.7, 10.0.0.1' } })
      assert.equal(clientIp(req), '203.0.113.7')
   })
   it('falls back when no proxy header is present', () => {
      assert.equal(clientIp(new Request('http://x')), 'unknown')
   })
})
