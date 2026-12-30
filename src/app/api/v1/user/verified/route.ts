import { eq } from 'drizzle-orm'
import { getSessionUserId } from '../../../../../../lib/session'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { unauthorized } from '@/features/auth'

// Called by the proxy (src/proxy.ts) with the visitor's own cookie; answers only for that session's user.
export async function GET() {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   try {
      const [user] = await db
         .select({ verified: UserTable.verified, deprecated: UserTable.deprecated })
         .from(UserTable)
         .where(eq(UserTable.id, userId))
      // A deleted account's old cookie is no longer a valid session.
      if (!user || user.deprecated) return unauthorized()
      return Response.json({ verified: !!user.verified })
   } catch (error) {
      console.error('Error fetching verification status:', error)
      return Response.json({ error: 'Failed to fetch verification status' }, { status: 500 })
   }
}
