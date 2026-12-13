import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { getSessionUserId } from '../../../../../lib/session'
import { db } from '@/drizzle/db'
import { TaskTable, TeamTable, UserTeamTable } from '@/drizzle/schema'
import { badRequest, getLedTeam, notFound, parseBody, unauthorized, uuid } from '@/features/auth'

const createSchema = z.object({
   name: z.string().trim().min(1, 'Invalid team name').max(100),
   description: z.string().trim().max(2000).optional().nullable(),
})

export async function POST(req: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(req, createSchema)
   if (!parsed.success) return badRequest(parsed.error)

   try {
      // Team and the leader's membership are created together.
      const teamId = await db.transaction(async (tx) => {
         const [team] = await tx
            .insert(TeamTable)
            .values({ name: parsed.data.name, description: parsed.data.description ?? '', teamLeader: userId })
            .returning({ id: TeamTable.id })
         await tx.insert(UserTeamTable).values({ userId, teamId: team.id })
         return team.id
      })
      return Response.json({ message: 'Team created successfully', id: teamId }, { status: 201 })
   } catch (error) {
      console.error('Error creating team:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}

// DELETE { teamId }: team leader only. Removes the team's tasks too (they were only reachable through the team).
export async function DELETE(req: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(req, z.object({ teamId: uuid }))
   if (!parsed.success) return badRequest('Invalid team ID')

   try {
      const team = await getLedTeam(userId, parsed.data.teamId)
      if (!team) return notFound('Team not found')
      await db.transaction(async (tx) => {
         await tx.delete(TaskTable).where(eq(TaskTable.teamId, team.id))
         await tx.delete(TeamTable).where(eq(TeamTable.id, team.id))
      })
      return Response.json({ message: 'Team deleted successfully' })
   } catch (error) {
      console.error('Error deleting team:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}

// PATCH { teamId, name?, description? }: team leader only.
export async function PATCH(req: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(
      req,
      z.object({
         teamId: uuid,
         name: z.string().trim().min(1, 'Invalid team name').max(100).optional(),
         description: z.string().trim().max(2000).optional(),
      })
   )
   if (!parsed.success) return badRequest(parsed.error)
   const { name, description } = parsed.data
   if (name === undefined && description === undefined) return badRequest('No changes provided')

   try {
      const team = await getLedTeam(userId, parsed.data.teamId)
      if (!team) return notFound('Team not found')
      await db
         .update(TeamTable)
         .set({ ...(name !== undefined && { name }), ...(description !== undefined && { description }) })
         .where(eq(TeamTable.id, team.id))
      return Response.json({ message: 'Team updated successfully' })
   } catch (error) {
      console.error('Error updating team:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}
