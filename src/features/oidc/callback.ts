import { readOidcFlow } from '../../../lib/oidcFlow'
import { logOidcError, type OidcClient } from './client'
import { claimedEmail, connectRefusal, decideLogin } from './rules'
import type { Account, Claims, ConnectError, LoginDecision, LoginError, NewAccount } from './rules'

/** Account lookups and writes the callback needs (accounts.ts; in memory in the tests). */
export type AccountStore = {
   findById: (id: string) => Promise<Account | null>
   findBySubject: (subject: string) => Promise<Account | null>
   findByEmail: (email: string) => Promise<Account | null>
   /** New account's id, or null when the email or the Pocket ID user was taken in the meantime. */
   create: (values: NewAccount) => Promise<string | null>
   /** Stores the Pocket ID user on a still unconnected account; null when that worked. */
   connect: (id: string, subject: string) => Promise<'already_connected' | 'subject_taken' | null>
}

/** Where to send the browser, and what to do with its session first. */
export type CallbackResult = { path: string; startSessionFor?: string; endSession?: true }

const CONNECT_PAGE = '/settings/pocket-id'
export const loginErrorPath = (error: LoginError) => `/login?error=${error}`
const connectErrorPath = (error: ConnectError) => `${CONNECT_PAGE}?error=${error}`

const login = async (accounts: AccountStore, claims: Claims): Promise<CallbackResult> => {
   const decide = async (): Promise<LoginDecision> => {
      const email = claimedEmail(claims)
      return decideLogin(
         claims,
         await accounts.findBySubject(claims.sub),
         email ? await accounts.findByEmail(email) : null
      )
   }

   let decision = await decide()
   if (decision.kind === 'create') {
      const userId = await accounts.create(decision.values)
      if (userId) return { path: '/', startSessionFor: userId }
      // Someone was faster (two first logins at once, or a signup): decide again with what is stored now.
      decision = await decide()
   }
   if (decision.kind === 'login') return { path: '/', startSessionFor: decision.userId }
   return { path: loginErrorPath(decision.kind === 'refuse' ? decision.error : 'failed') }
}

const connect = async (accounts: AccountStore, claims: Claims, userId: string): Promise<CallbackResult> => {
   const refusal =
      connectRefusal(claims, await accounts.findById(userId), await accounts.findBySubject(claims.sub)) ??
      (await accounts.connect(userId, claims.sub))
   // A deleted account's session is over, and the settings can't be opened with it.
   if (refusal === 'account_deleted') return { path: loginErrorPath('account_deleted'), endSession: true }
   return { path: refusal ? connectErrorPath(refusal) : CONNECT_PAGE }
}

/** The whole callback except for the cookies, which the route reads and writes. */
export const runCallback = async (
   { client, accounts }: { client: OidcClient; accounts: AccountStore },
   { flowToken, search, sessionUserId }: { flowToken?: string; search: string; sessionUserId: string | null }
): Promise<CallbackResult> => {
   const flow = await readOidcFlow(flowToken)
   // Logged-in visitors can't open the login page, so they get the message in the settings.
   const failed = { path: sessionUserId ? connectErrorPath('failed') : loginErrorPath('failed') }
   if (!flow) return failed
   if (flow.mode === 'connect' && flow.userId !== sessionUserId) {
      return sessionUserId ? { path: connectErrorPath('other_user') } : failed
   }

   try {
      const claims = await client.finish(flow, search)
      return flow.mode === 'connect' ? await connect(accounts, claims, flow.userId) : await login(accounts, claims)
   } catch (error) {
      logOidcError(flow.mode, error)
      return failed
   }
}
