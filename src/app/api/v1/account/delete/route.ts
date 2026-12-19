import { eq } from 'drizzle-orm'
import { endSession, getSessionUserId } from '../../../../../../lib/session'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { notFound, unauthorized } from '@/features/auth'

export async function DELETE() {
   try {
      const userId = await getSessionUserId()
      if (!userId) return unauthorized()

      // Only the logged-in user's row (this update used to have no WHERE and hit every account).
      // oidcSubject stays, so a later Pocket ID login is refused instead of creating a new account.
      const deleted = await db
         .update(UserTable)
         .set({ deprecated: true, deprecatedAt: new Date(), verified: false, password: null })
         .where(eq(UserTable.id, userId))
         .returning({ id: UserTable.id })
      if (deleted.length === 0) return notFound('User not found')

      await endSession()
      return Response.json({ message: 'Account deleted successfully' })
   } catch (error) {
      console.error('Error deleting account:', error)
      return Response.json({ error: 'Failed to delete the account' }, { status: 500 })
   }
}
