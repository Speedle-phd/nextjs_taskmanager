import { z } from 'zod'

// Who may log in or connect with Pocket ID. Pure: rows and claims in, decision out.
export const REQUIRED_GROUP = 'taskmanager-users'

export type Claims = { sub: string } & Record<string, unknown>
export type Account = { id: string; deprecated: boolean | null; oidcSubject: string | null }
export type NewAccount = { email: string; fname: string | null; lname: string | null; oidcSubject: string }

export type LoginError = 'not_in_group' | 'email_taken' | 'account_deleted' | 'no_email' | 'failed'
export type ConnectError =
   | 'not_in_group'
   | 'account_deleted'
   | 'already_connected'
   | 'subject_taken'
   | 'other_user'
   | 'failed'

export type LoginDecision =
   | { kind: 'login'; userId: string }
   | { kind: 'create'; values: NewAccount }
   | { kind: 'refuse'; error: LoginError }

/** Only an array with exactly this entry counts: a string such as "taskmanager-users-old" must not match. */
export const isInGroup = (groups: unknown) => Array.isArray(groups) && groups.some((group) => group === REQUIRED_GROUP)

/** Lowercased email claim, or null when it is missing or not an address. */
export const claimedEmail = (claims: Claims) => {
   const parsed = z.string().trim().toLowerCase().email().max(254).safeParse(claims.email)
   return parsed.success ? parsed.data : null
}

const claimedName = (value: unknown) => (typeof value === 'string' && value.trim().slice(0, 100)) || null

export const decideLogin = (claims: Claims, bySubject: Account | null, byEmail: Account | null): LoginDecision => {
   if (!isInGroup(claims.groups)) return { kind: 'refuse', error: 'not_in_group' }
   if (bySubject) {
      return bySubject.deprecated
         ? { kind: 'refuse', error: 'account_deleted' }
         : { kind: 'login', userId: bySubject.id }
   }
   const email = claimedEmail(claims)
   if (!email) return { kind: 'refuse', error: 'no_email' }
   // Never linked by email: whoever controls the address in Pocket ID could take the account over.
   if (byEmail) return { kind: 'refuse', error: 'email_taken' }
   return {
      kind: 'create',
      values: {
         email,
         fname: claimedName(claims.given_name),
         lname: claimedName(claims.family_name),
         oidcSubject: claims.sub,
      },
   }
}

/** Null: the account may be connected to this Pocket ID user. */
export const connectRefusal = (claims: Claims, account: Account | null, bySubject: Account | null): ConnectError | null => {
   if (!account || account.deprecated) return 'account_deleted'
   if (!isInGroup(claims.groups)) return 'not_in_group'
   if (account.oidcSubject) return 'already_connected'
   if (bySubject) return 'subject_taken'
   return null
}
