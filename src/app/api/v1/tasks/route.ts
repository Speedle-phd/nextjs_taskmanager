import { eq } from 'drizzle-orm'
import { getSessionUserId } from '../../../../../lib/session'
import { db } from '@/drizzle/db'
import { TaskTable } from '@/drizzle/schema'
import { badRequest, getAccessibleTask, notFound, parseBody, unauthorized } from '@/features/auth'
import { taskUpdateSchema } from '@/zod/personalTask'

// PATCH { id, ...changes }: edit a task the user owns or shares through a team.
export async function PATCH(req: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(req, taskUpdateSchema)
   if (!parsed.success) return badRequest(parsed.error)

   const { id, ...changes } = parsed.data
   const defined = Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== undefined))
   if (Object.keys(defined).length === 0) return badRequest('No changes provided')

   try {
      const task = await getAccessibleTask(userId, id)
      if (!task) return notFound('Task not found')
      const updatedTask = await db.update(TaskTable).set(defined).where(eq(TaskTable.id, id)).returning()
      return Response.json(updatedTask)
   } catch (error) {
      console.error('Error updating task:', error)
      return Response.json({ error: 'Error updating task' }, { status: 500 })
   }
}
