import { and, eq, isNull } from 'drizzle-orm'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { emailMatches } from '@/features/auth'
import type { AccountStore } from './callback'

const accountColumns = { id: UserTable.id, deprecated: UserTable.deprecated, oidcSubject: UserTable.oidcSubject }

// Drizzle wraps the driver's error.
const isUniqueViolation = (error: unknown) => {
   const e = error as { code?: string; cause?: { code?: string } } | null
   return (e?.cause?.code ?? e?.code) === '23505'
}

export const accountStore: AccountStore = {
   findById: async (id) => (await db.select(accountColumns).from(UserTable).where(eq(UserTable.id, id)))[0] ?? null,
   findBySubject: async (subject) =>
      (await db.select(accountColumns).from(UserTable).where(eq(UserTable.oidcSubject, subject)))[0] ?? null,
   findByEmail: async (email) => (await db.select(accountColumns).from(UserTable).where(emailMatches(email)))[0] ?? null,

   create: async (values) => {
      // No password; verified because the admin approved the person through the group.
      const [user] = await db
         .insert(UserTable)
         .values({ ...values, role: 'user', verified: true })
         .onConflictDoNothing()
         .returning({ id: UserTable.id })
      return user?.id ?? null
   },

   connect: async (id, subject) => {
      try {
         const updated = await db
            .update(UserTable)
            .set({ oidcSubject: subject })
            .where(and(eq(UserTable.id, id), isNull(UserTable.oidcSubject)))
            .returning({ id: UserTable.id })
         return updated.length > 0 ? null : 'already_connected'
      } catch (error) {
         if (isUniqueViolation(error)) return 'subject_taken'
         throw error
      }
   },
}
