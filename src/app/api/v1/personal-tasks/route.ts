import { getSessionUserId } from '../../../../../lib/session';
import { eq } from 'drizzle-orm';
import { db } from '@/drizzle/db';
import { TaskTable, UserTaskTable } from '@/drizzle/schema';

export async function GET() {
   try {

      const userId = await getSessionUserId()
      if (!userId) {
         return new Response('Unauthorized', { status: 401 })
      }

      const db_tasks = await db.select().from(UserTaskTable).innerJoin(TaskTable, eq(UserTaskTable.taskId, TaskTable.id)).where(eq(UserTaskTable.userId, userId))

      const tasks = db_tasks
         .map((userTask) => userTask.tasks)
         .filter((task): task is NonNullable<typeof task> => !!task)

      return new Response(JSON.stringify(tasks), {
         status: 200,
         headers: {
            'Content-Type': 'application/json',
         },
      })

   } catch (error) {
      console.error('Error fetching personal tasks:', error)
      return new Response('Internal Server Error', { status: 500 })
   }
}