import { revalidatePath } from 'next/cache'
import { getSessionUserId } from '../../../../../lib/session'
import { db } from '@/drizzle/db'
import { TaskTable, UserTaskTable } from '@/drizzle/schema'
import { badRequest, isTeamMember, notFound, parseBody, unauthorized } from '@/features/auth'
import { teamTaskCreateSchema } from '@/zod/personalTask'

// POST { teamId, title, ... }: a team member creates a task for the team.
export async function POST(request: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(request, teamTaskCreateSchema)
   if (!parsed.success) return badRequest(parsed.error)
   const { title, description, dueDate, priority, teamId } = parsed.data

   try {
      if (!(await isTeamMember(userId, teamId))) return notFound('Team not found')
      // The creator link is kept for the dashboard statistics.
      const task = await db.transaction(async (tx) => {
         const [created] = await tx
            .insert(TaskTable)
            .values({ title, description, dueDate: dueDate ?? null, priority: priority ?? 'MEDIUM', teamId })
            .returning()
         await tx.insert(UserTaskTable).values({ userId, taskId: created.id })
         return created
      })
      revalidatePath(`/tasks/team-tasks/${teamId}`)
      return Response.json([task], { status: 201 })
   } catch (error) {
      console.error('Error adding team task:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}
