import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { getSessionUserId } from '../../../../../../lib/session'
import { db } from '@/drizzle/db'
import { TaskTable, UserTable, UserTeamTable } from '@/drizzle/schema'
import { badRequest, getAccessibleTask, notFound, parseBody, unauthorized, uuid } from '@/features/auth'

const assignSchema = z.object({
   taskId: uuid,
   teamId: uuid,
   members: z.array(z.string().max(300)).max(100),
})

// Assignees are stored as display names, the same way the assign dialog shows them.
const displayName = (m: { fname: string | null; lname: string | null; email: string }) =>
   !m.fname && !m.lname ? m.email : `${m.fname} ${m.lname}`

// PATCH { taskId, teamId, members }: a team member assigns the team's task to other members.
export async function PATCH(request: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(request, assignSchema)
   if (!parsed.success) return badRequest(parsed.error)
   const { taskId, teamId, members } = parsed.data

   try {
      const task = await getAccessibleTask(userId, taskId)
      if (!task || task.teamId !== teamId) return notFound('Task not found')

      const teamMembers = await db
         .select({ fname: UserTable.fname, lname: UserTable.lname, email: UserTable.email })
         .from(UserTeamTable)
         .innerJoin(UserTable, eq(UserTeamTable.userId, UserTable.id))
         .where(eq(UserTeamTable.teamId, teamId))
      const allowed = new Set(teamMembers.map(displayName))
      if (members.some((m) => !allowed.has(m))) return badRequest('Tasks can only be assigned to team members')

      await db.update(TaskTable).set({ assignedTo: [...new Set(members)] }).where(eq(TaskTable.id, taskId))
      return Response.json({ message: 'Task updated successfully' })
   } catch (error) {
      console.error('Error assigning task:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}
