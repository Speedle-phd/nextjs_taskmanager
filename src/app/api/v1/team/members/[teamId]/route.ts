import { eq } from 'drizzle-orm'
import { getSessionUserId } from '../../../../../../../lib/session'
import { db } from '@/drizzle/db'
import { UserTable, UserTeamTable } from '@/drizzle/schema'
import { isTeamMember, notFound, publicUserColumns, unauthorized, uuid } from '@/features/auth'

// Members of a team the user belongs to. Public fields only.
export async function GET(_: Request, { params }: { params: Promise<{ teamId: string }> }) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const teamId = uuid.safeParse((await params).teamId)
   if (!teamId.success) return notFound('Team not found')

   try {
      if (!(await isTeamMember(userId, teamId.data))) return notFound('Team not found')
      const members = await db
         .select(publicUserColumns)
         .from(UserTeamTable)
         .innerJoin(UserTable, eq(UserTeamTable.userId, UserTable.id))
         .where(eq(UserTeamTable.teamId, teamId.data))
      return Response.json({ members })
   } catch (error) {
      console.error('Error fetching team members:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}
