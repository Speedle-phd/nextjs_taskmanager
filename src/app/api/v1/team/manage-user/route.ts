import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { getSessionUserId } from '../../../../../../lib/session'
import { db } from '@/drizzle/db'
import { UserTable, UserTeamTable } from '@/drizzle/schema'
import {
   badRequest,
   emailMatches,
   forbidden,
   getLedTeam,
   isTeamMember,
   notFound,
   parseBody,
   unauthorized,
   uuid,
} from '@/features/auth'

// POST { email, teamId }: the team leader adds a user by email.
export async function POST(req: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(req, z.object({ email: z.string().trim().email('Invalid email address'), teamId: uuid }))
   if (!parsed.success) return badRequest(parsed.error)

   try {
      const team = await getLedTeam(userId, parsed.data.teamId)
      if (!team) return notFound('Team not found')

      const [user] = await db
         .select({ id: UserTable.id })
         .from(UserTable)
         .where(and(emailMatches(parsed.data.email), eq(UserTable.deprecated, false)))
      if (!user) return notFound('User not found')

      const added = await db
         .insert(UserTeamTable)
         .values({ userId: user.id, teamId: team.id })
         .onConflictDoNothing()
         .returning()
      if (added.length === 0) return Response.json({ error: 'This user is already in the team' }, { status: 409 })
      return Response.json({ message: 'User added to team successfully' })
   } catch (error) {
      console.error('Error adding user to team:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}

// DELETE { teamId, userId }: the leader removes a member, or a member leaves (removes themselves).
export async function DELETE(req: Request) {
   const sessionUserId = await getSessionUserId()
   if (!sessionUserId) return unauthorized()
   const parsed = await parseBody(req, z.object({ teamId: uuid, userId: uuid }))
   if (!parsed.success) return badRequest(parsed.error)
   const { teamId, userId: memberId } = parsed.data

   try {
      if (!(await isTeamMember(sessionUserId, teamId))) return notFound('Team not found')
      const ledTeam = await getLedTeam(sessionUserId, teamId)
      const leaving = memberId === sessionUserId
      if (!leaving && !ledTeam) return forbidden('Only the team leader can remove other members')
      if (leaving && ledTeam) {
         return badRequest('The team leader cannot leave the team. Delete the team instead.')
      }

      const removed = await db
         .delete(UserTeamTable)
         .where(and(eq(UserTeamTable.userId, memberId), eq(UserTeamTable.teamId, teamId)))
         .returning()
      if (removed.length === 0) return notFound('Member not found')
      return Response.json({ message: leaving ? 'You left the team' : 'User removed from team successfully' })
   } catch (error) {
      console.error('Error removing user from team:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}
