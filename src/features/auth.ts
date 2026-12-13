import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/drizzle/db'
import { TaskTable, TeamTable, UserTable, UserTaskTable, UserTeamTable } from '@/drizzle/schema'

// Authorization helpers shared by route handlers and server components.
// Rule: take the user id from the session only, check access in the query, answer 404 for other people's data.

/** User fields that may leave the server about *other* users (never the password hash). */
export const publicUserColumns = {
   id: UserTable.id,
   email: UserTable.email,
   fname: UserTable.fname,
   lname: UserTable.lname,
}
export type PublicUser = { id: string; email: string; fname: string | null; lname: string | null }

export const unauthorized = () => Response.json({ error: 'Unauthorized' }, { status: 401 })
export const notFound = (what = 'Not found') => Response.json({ error: what }, { status: 404 })
export const forbidden = (message: string) => Response.json({ error: message }, { status: 403 })
export const badRequest = (error: z.ZodError | string) =>
   Response.json(
      { error: typeof error === 'string' ? error : error.issues.map((i) => i.message).join(', ') },
      { status: 400 }
   )

/** Parses a JSON body with the schema; a malformed body counts as invalid input, not a server error. */
export const parseBody = async <T extends z.ZodTypeAny>(req: Request, schema: T) => {
   const raw = await req.json().catch(() => undefined)
   return schema.safeParse(raw) as z.SafeParseReturnType<unknown, z.infer<T>>
}

export const uuid = z.string().uuid('Invalid id')

/** Case-insensitive email match (older accounts may be stored with capitals). */
export const emailMatches = (email: string) => sql`lower(${UserTable.email}) = ${email.trim().toLowerCase()}`

export const isTeamMember = async (userId: string, teamId: string) => {
   const rows = await db
      .select({ userId: UserTeamTable.userId })
      .from(UserTeamTable)
      .where(and(eq(UserTeamTable.userId, userId), eq(UserTeamTable.teamId, teamId)))
      .limit(1)
   return rows.length > 0
}

/** The team if the user leads it. */
export const getLedTeam = async (userId: string, teamId: string) => {
   const [team] = await db
      .select()
      .from(TeamTable)
      .where(and(eq(TeamTable.id, teamId), eq(TeamTable.teamLeader, userId)))
   return team ?? null
}

/**
 * The task if the user may see and change it: a team task needs team membership,
 * a personal task needs the user's own link to it.
 */
export const getAccessibleTask = async (userId: string, taskId: string) => {
   const [task] = await db.select().from(TaskTable).where(eq(TaskTable.id, taskId))
   if (!task) return null
   if (task.teamId) return (await isTeamMember(userId, task.teamId)) ? task : null
   const link = await db
      .select({ taskId: UserTaskTable.taskId })
      .from(UserTaskTable)
      .where(and(eq(UserTaskTable.userId, userId), eq(UserTaskTable.taskId, taskId)))
      .limit(1)
   return link.length > 0 ? task : null
}
