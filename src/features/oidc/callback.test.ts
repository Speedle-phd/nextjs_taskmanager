import assert from 'node:assert/strict'
import { after, before, beforeEach, describe, it, mock } from 'node:test'
import { FAKE_CLIENT, startFakeOidcServer } from '../../../tests/fakeOidcServer'
import { signSessionToken } from '../../../lib/session'
import { runCallback, type AccountStore } from './callback'
import { createOidcClient, type OidcClient } from './client'
import type { Account, NewAccount } from './rules'

// The whole flow against a small fake OpenID provider, with the accounts in memory.
process.env.JWT_SECRET = 'test-secret-only-for-tests'

const CALLBACK = 'https://tasks.example.com/api/v1/auth/oidc/callback'
const PERSON = {
   sub: 'pocket-1',
   email: 'Ada@Example.com',
   given_name: 'Ada',
   family_name: 'Lovelace',
   groups: ['taskmanager-users'],
}

type Row = Account & { email: string }

/** Enforces the same unique constraints as the users table. */
const memoryStore = (rows: Row[] = []) => {
   const find = async (match: (row: Row) => boolean) => rows.find(match) ?? null
   const store: AccountStore = {
      findById: (id) => find((row) => row.id === id),
      findBySubject: (subject) => find((row) => row.oidcSubject === subject),
      findByEmail: (email) => find((row) => row.email.toLowerCase() === email),
      create: async (values: NewAccount) => {
         if (rows.some((row) => row.email === values.email || row.oidcSubject === values.oidcSubject)) return null
         const id = `new-${rows.length + 1}`
         rows.push({ id, deprecated: false, email: values.email, oidcSubject: values.oidcSubject })
         return id
      },
      connect: async (id, subject) => {
         if (rows.some((row) => row.oidcSubject === subject)) return 'subject_taken'
         const row = rows.find((r) => r.id === id && r.oidcSubject === null)
         if (!row) return 'already_connected'
         row.oidcSubject = subject
         return null
      },
   }
   return { rows, store }
}
const row = (changes: Partial<Row> = {}): Row => ({
   id: 'user-1',
   email: 'grace@example.com',
   deprecated: false,
   oidcSubject: null,
   ...changes,
})

let provider: Awaited<ReturnType<typeof startFakeOidcServer>>
let client: OidcClient
const log = mock.method(console, 'error', () => undefined)

const newClient = (clientSecret = FAKE_CLIENT.secret) =>
   createOidcClient({ issuer: new URL(provider.issuer), clientId: FAKE_CLIENT.id, clientSecret }, CALLBACK)

before(async () => {
   provider = await startFakeOidcServer()
})
after(() => provider.close())
beforeEach(() => {
   provider.state.down = false
   provider.state.signWithForeignKey = false
   provider.state.requests.length = 0
   log.mock.resetCalls()
   client = newClient()
})

const FAILED = { path: '/login?error=failed' }

describe('login', () => {
   const login = async (
      accounts: AccountStore,
      claims: Record<string, unknown> = PERSON,
      options: Parameters<typeof provider.authorize>[2] = {}
   ) => {
      const { url, flowToken } = await client.start({ mode: 'login' })
      const search = provider.authorize(url, claims, options)
      return runCallback({ client, accounts }, { flowToken, search, sessionUserId: null })
   }

   it('asks for the right things', async () => {
      const { searchParams } = new URL((await client.start({ mode: 'login' })).url)
      assert.equal(searchParams.get('redirect_uri'), CALLBACK)
      assert.equal(searchParams.get('response_type'), 'code')
      assert.equal(searchParams.get('scope'), 'openid profile email groups')
      assert.equal(searchParams.get('code_challenge_method'), 'S256')
      for (const name of ['state', 'nonce', 'code_challenge']) assert.ok(searchParams.get(name), name)
   })

   it('creates an account on the first login and finds it again later, also with a new email', async () => {
      const { rows, store } = memoryStore()
      assert.deepEqual(await login(store), { path: '/', startSessionFor: 'new-1' })
      assert.equal(rows[0].email, 'ada@example.com')
      assert.deepEqual(await login(store, { ...PERSON, email: 'new@example.com' }), {
         path: '/',
         startSessionFor: 'new-1',
      })
      assert.equal(rows.length, 1)
      assert.equal(rows[0].email, 'ada@example.com')
   })

   it('refuses an email that has an account, and changes nothing', async () => {
      const { rows, store } = memoryStore([row({ email: 'ADA@example.com', deprecated: true })])
      const unchanged = structuredClone(rows)
      assert.deepEqual(await login(store), { path: '/login?error=email_taken' })
      assert.deepEqual(rows, unchanged)
   })

   it('refuses people outside the group and deleted accounts', async () => {
      const { rows, store } = memoryStore([row({ oidcSubject: 'pocket-1', deprecated: true })])
      assert.deepEqual(await login(store, { ...PERSON, groups: ['other'] }), { path: '/login?error=not_in_group' })
      assert.deepEqual(await login(store), { path: '/login?error=account_deleted' })
      assert.equal(rows.length, 1)
   })

   it('handles two first logins at the same time', async () => {
      const { rows, store } = memoryStore()
      // Both look before either one creates the account.
      let waiting = 0
      let release = () => {}
      const bothLooked = new Promise<void>((resolve) => (release = resolve))
      const racing: AccountStore = {
         ...store,
         create: async (values) => {
            if (++waiting === 2) release()
            await bothLooked
            return store.create(values)
         },
      }
      const results = await Promise.all([login(racing), login(racing)])
      assert.deepEqual(results, Array(2).fill({ path: '/', startSessionFor: 'new-1' }))
      assert.equal(rows.length, 1)
   })

   it('refuses when a signup takes the email in the meantime', async () => {
      const { rows, store } = memoryStore()
      const racing: AccountStore = {
         ...store,
         create: async (values) => {
            rows.push(row({ email: 'ada@example.com' }))
            return store.create(values)
         },
      }
      assert.deepEqual(await login(racing), { path: '/login?error=email_taken' })
   })

   it('reads groups and email from userinfo when the ID token has none', async () => {
      const { store } = memoryStore()
      assert.deepEqual(await login(store, { sub: 'pocket-1' }, { userinfo: PERSON }), {
         path: '/',
         startSessionFor: 'new-1',
      })
      assert.deepEqual(await login(store, { sub: 'pocket-2' }, { userinfo: PERSON }), FAILED)
   })

   it('refuses a wrong state, wrong nonce and wrong signature', async () => {
      const { rows, store } = memoryStore()
      assert.deepEqual(await login(store, PERSON, { state: 'other' }), FAILED)
      assert.deepEqual(await login(store, PERSON, { nonce: 'other' }), FAILED)
      provider.state.signWithForeignKey = true
      assert.deepEqual(await login(store), FAILED)
      assert.equal(rows.length, 0)
   })

   it('refuses a callback without a started login, or with a session as its cookie', async () => {
      const { store } = memoryStore()
      const { url, flowToken } = await client.start({ mode: 'login' })
      for (const token of [undefined, await signSessionToken('user-1'), `${flowToken}x`]) {
         const search = provider.authorize(url, PERSON)
         const result = await runCallback({ client, accounts: store }, { flowToken: token, search, sessionUserId: null })
         assert.deepEqual(result, FAILED)
      }
      assert.ok(!provider.state.requests.includes('/token'))
   })

   it('refuses a code from another login (PKCE) and a cancelled login', async () => {
      const { store } = memoryStore()
      const mine = await client.start({ mode: 'login' })
      const theirs = await client.start({ mode: 'login' })
      const state = new URL(mine.url).searchParams.get('state')!
      const nonce = new URL(mine.url).searchParams.get('nonce')!
      for (const search of [
         provider.authorize(theirs.url, PERSON, { state, nonce }),
         `?${new URLSearchParams({ error: 'access_denied', state, iss: provider.issuer })}`,
      ]) {
         const result = await runCallback(
            { client, accounts: store },
            { flowToken: mine.flowToken, search, sessionUserId: null }
         )
         assert.deepEqual(result, FAILED)
      }
   })

   it('logs failures without secrets, codes or claims', async () => {
      const { store } = memoryStore()
      client = newClient('wrong-secret')
      assert.deepEqual(await login(store), FAILED)
      const output = log.mock.calls.flatMap((call) => call.arguments).join(' ')
      assert.match(output, /Pocket ID login failed: .*invalid_client/)
      assert.doesNotMatch(output, /wrong-secret|ada@|pocket-1/i)
   })

   it('tries discovery again after the provider was down', async () => {
      provider.state.down = true
      await assert.rejects(client.start({ mode: 'login' }))
      provider.state.down = false
      await client.start({ mode: 'login' })
      await client.start({ mode: 'login' })
      // Once failed, once loaded, then kept.
      assert.equal(provider.state.requests.length, 2)
   })
})

describe('connect', () => {
   const connect = async (accounts: AccountStore, sessionUserId: string | null, claims: Record<string, unknown> = PERSON) => {
      const { url, flowToken } = await client.start({ mode: 'connect', userId: 'user-1' })
      const search = provider.authorize(url, claims)
      return runCallback({ client, accounts }, { flowToken, search, sessionUserId })
   }

   it('stores only the Pocket ID user', async () => {
      const { rows, store } = memoryStore([row()])
      assert.deepEqual(await connect(store, 'user-1'), { path: '/settings/pocket-id' })
      assert.deepEqual(rows, [row({ oidcSubject: 'pocket-1' })])
   })

   it('refuses another or no session user, before asking the provider', async () => {
      const { rows, store } = memoryStore([row(), row({ id: 'user-2', email: 'b@example.com' })])
      assert.deepEqual(await connect(store, 'user-2'), { path: '/settings/pocket-id?error=other_user' })
      assert.deepEqual(await connect(store, null), FAILED)
      assert.ok(rows.every((r) => r.oidcSubject === null))
      assert.ok(!provider.state.requests.includes('/token'))
   })

   it('refuses a connected account and a Pocket ID user of another account', async () => {
      const connected = memoryStore([row({ oidcSubject: 'pocket-9' })])
      assert.deepEqual(await connect(connected.store, 'user-1'), { path: '/settings/pocket-id?error=already_connected' })
      assert.equal(connected.rows[0].oidcSubject, 'pocket-9')
      const taken = memoryStore([row(), row({ id: 'user-2', oidcSubject: 'pocket-1' })])
      assert.deepEqual(await connect(taken.store, 'user-1'), { path: '/settings/pocket-id?error=subject_taken' })
      assert.equal(taken.rows[0].oidcSubject, null)
   })

   it('refuses people outside the group and ends the session of a deleted account', async () => {
      const { store } = memoryStore([row()])
      assert.deepEqual(await connect(store, 'user-1', { ...PERSON, groups: 'taskmanager-users' }), {
         path: '/settings/pocket-id?error=not_in_group',
      })
      const deleted = memoryStore([row({ deprecated: true })])
      assert.deepEqual(await connect(deleted.store, 'user-1'), {
         path: '/login?error=account_deleted',
         endSession: true,
      })
      assert.equal(deleted.rows[0].oidcSubject, null)
   })
})
