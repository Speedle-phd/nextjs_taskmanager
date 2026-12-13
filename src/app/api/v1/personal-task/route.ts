import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { getSessionUserId } from '../../../../../lib/session'
import { db } from '@/drizzle/db'
import { TaskTable, UserTaskTable } from '@/drizzle/schema'
import { badRequest, getAccessibleTask, notFound, parseBody, unauthorized } from '@/features/auth'
import { taskCreateSchema } from '@/zod/personalTask'

export async function POST(request: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(request, taskCreateSchema)
   if (!parsed.success) return badRequest(parsed.error)

   try {
      const { title, description, dueDate, priority } = parsed.data
      // Task and its owner link are created together or not at all.
      const task = await db.transaction(async (tx) => {
         const [created] = await tx
            .insert(TaskTable)
            .values({ title, description, dueDate: dueDate ?? null, priority: priority ?? 'MEDIUM' })
            .returning()
         await tx.insert(UserTaskTable).values({ userId, taskId: created.id })
         return created
      })
      revalidatePath('/tasks')
      return Response.json([task], { status: 201 })
   } catch (error) {
      console.error('Error adding personal task:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}

// DELETE { taskId }: own personal tasks, or tasks of a team the user belongs to.
export async function DELETE(request: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(request, z.object({ taskId: z.string().uuid('Invalid task id') }))
   if (!parsed.success) return badRequest(parsed.error)

   try {
      const task = await getAccessibleTask(userId, parsed.data.taskId)
      if (!task) return notFound('Task not found')
      await db.delete(TaskTable).where(eq(TaskTable.id, task.id))
      revalidatePath('/tasks')
      return Response.json({ message: 'Task deleted successfully' })
   } catch (error) {
      console.error('Error deleting task:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}
