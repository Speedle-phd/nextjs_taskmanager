// Browser calls to the task endpoints. Each throws an Error with the server's message on failure.
import type { TaskPriority, TaskStatus } from './model'

const send = async (url: string, method: string, body: unknown) => {
   const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
   })
   if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(typeof data?.error === 'string' ? data.error : 'Something went wrong. Please try again.')
   }
   return res.json().catch(() => null)
}

export type TaskInput = {
   title: string
   description: string
   /** ISO string, or null for no due date. */
   dueDate: string | null
   priority: TaskPriority
}

export const createTask = (input: TaskInput, teamId?: string) =>
   teamId ? send('/api/v1/team-task', 'POST', { ...input, teamId }) : send('/api/v1/personal-task', 'POST', input)

export const updateTask = (
   id: string,
   changes: Partial<TaskInput> & { status?: TaskStatus }
) => send('/api/v1/tasks', 'PATCH', { id, ...changes })

export const deleteTask = (taskId: string) => send('/api/v1/personal-task', 'DELETE', { taskId })

export const assignTask = (taskId: string, teamId: string, members: string[]) =>
   send('/api/v1/team-task/assign', 'PATCH', { taskId, teamId, members })
