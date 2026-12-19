import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { errorMessage, LOGIN_ERRORS } from './messages'
import { connectRefusal, decideLogin, isInGroup, type Account, type Claims } from './rules'
import { readOidcSettings } from './settings'

const CLAIMS: Claims = {
   sub: 'pocket-1',
   email: 'Ada@Example.com',
   given_name: 'Ada',
   family_name: 'Lovelace',
   groups: ['family', 'taskmanager-users'],
}
const account = (changes: Partial<Account> = {}): Account => ({
   id: 'user-1',
   deprecated: false,
   oidcSubject: null,
   ...changes,
})

describe('isInGroup', () => {
   it('needs an array with exactly the group', () => {
      assert.equal(isInGroup(['taskmanager-users']), true)
      assert.equal(isInGroup(['a', 'taskmanager-users', 'b']), true)
   })

   it('rejects everything else', () => {
      const others = [
         undefined,
         null,
         [],
         'taskmanager-users',
         'x taskmanager-users',
         { 0: 'taskmanager-users' },
         ['taskmanager-users-old'],
         ['Taskmanager-Users'],
         [' taskmanager-users'],
         [['taskmanager-users']],
      ]
      for (const groups of others) assert.equal(isInGroup(groups), false, JSON.stringify(groups))
   })
})

describe('decideLogin', () => {
   it('logs in the account with this Pocket ID user, whatever the email says', () => {
      const own = account({ oidcSubject: 'pocket-1' })
      const other = account({ id: 'user-2' })
      assert.deepEqual(decideLogin(CLAIMS, own, other), { kind: 'login', userId: 'user-1' })
      assert.deepEqual(decideLogin({ ...CLAIMS, email: undefined }, own, null), { kind: 'login', userId: 'user-1' })
   })

   it('refuses a deleted account', () => {
      const deleted = account({ oidcSubject: 'pocket-1', deprecated: true })
      assert.deepEqual(decideLogin(CLAIMS, deleted, deleted), { kind: 'refuse', error: 'account_deleted' })
   })

   it('checks the group before anything else', () => {
      for (const groups of [undefined, 'taskmanager-users', ['other']]) {
         assert.deepEqual(decideLogin({ ...CLAIMS, groups }, account({ oidcSubject: 'pocket-1' }), null), {
            kind: 'refuse',
            error: 'not_in_group',
         })
      }
   })

   it('never links by email, also not to a deleted account', () => {
      for (const deprecated of [false, true, null]) {
         assert.deepEqual(decideLogin(CLAIMS, null, account({ deprecated })), { kind: 'refuse', error: 'email_taken' })
      }
   })

   it('creates an account with a lowercased email', () => {
      assert.deepEqual(decideLogin(CLAIMS, null, null), {
         kind: 'create',
         values: { email: 'ada@example.com', fname: 'Ada', lname: 'Lovelace', oidcSubject: 'pocket-1' },
      })
   })

   it('copes with missing names', () => {
      const decision = decideLogin({ ...CLAIMS, given_name: ' ', family_name: undefined }, null, null)
      assert.equal(decision.kind, 'create')
      if (decision.kind === 'create') {
         assert.equal(decision.values.fname, null)
         assert.equal(decision.values.lname, null)
      }
   })

   it('refuses a new account without a usable email', () => {
      for (const email of [undefined, '', 'nope', 42]) {
         assert.deepEqual(decideLogin({ ...CLAIMS, email }, null, null), { kind: 'refuse', error: 'no_email' })
      }
   })
})

describe('connectRefusal', () => {
   it('allows an unconnected account', () => {
      assert.equal(connectRefusal(CLAIMS, account(), null), null)
   })

   it('refuses every other case', () => {
      const taken = account({ id: 'user-2', oidcSubject: 'pocket-1' })
      assert.equal(connectRefusal(CLAIMS, null, null), 'account_deleted')
      assert.equal(connectRefusal(CLAIMS, account({ deprecated: true }), null), 'account_deleted')
      assert.equal(connectRefusal({ ...CLAIMS, groups: 'taskmanager-users' }, account(), null), 'not_in_group')
      assert.equal(connectRefusal(CLAIMS, account({ oidcSubject: 'pocket-9' }), null), 'already_connected')
      assert.equal(connectRefusal(CLAIMS, account(), taken), 'subject_taken')
   })
})

describe('readOidcSettings', () => {
   const ALL = { OIDC_ISSUER: 'https://id.example.com', OIDC_CLIENT_ID: 'my-client', OIDC_CLIENT_SECRET: 'my-secret' }

   it('is on with all three settings', () => {
      const { settings, warning } = readOidcSettings(ALL)
      assert.equal(settings?.issuer.href, 'https://id.example.com/')
      assert.equal(warning, null)
   })

   it('is off without a warning when nothing is set', () => {
      assert.deepEqual(readOidcSettings({}), { settings: null, warning: null })
   })

   it('is off when partly set, and names only the missing settings', () => {
      const { settings, warning } = readOidcSettings({ ...ALL, OIDC_CLIENT_ID: undefined })
      assert.equal(settings, null)
      assert.match(warning!, /OIDC_CLIENT_ID$/)
      assert.doesNotMatch(warning!, /my-secret|id\.example\.com/)
   })

   it('is off when the issuer is not an https address', () => {
      for (const OIDC_ISSUER of ['id.example.com', 'http://id.example.com', 'ftp://localhost']) {
         const { settings, warning } = readOidcSettings({ ...ALL, OIDC_ISSUER })
         assert.equal(settings, null)
         assert.doesNotMatch(warning!, /example\.com|my-secret/)
      }
   })
})

describe('errorMessage', () => {
   it('only knows the fixed codes', () => {
      assert.equal(errorMessage(LOGIN_ERRORS, 'failed'), LOGIN_ERRORS.failed)
      for (const code of [undefined, 'Call 0800 …', 'toString', '__proto__', ['failed', 'failed']]) {
         assert.equal(errorMessage(LOGIN_ERRORS, code), null)
      }
   })
})
