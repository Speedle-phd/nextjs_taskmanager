// Server-only reads for the task screens. Callers pass the session user id.
import { and, asc, eq, isNull, sql } from 'drizzle-orm'
import { db } from '@/drizzle/db'
import { TaskTable, TeamTable, UserTaskTable, UserTeamTable } from '@/drizzle/schema'

const taskColumns = {
   id: TaskTable.id,
   title: TaskTable.title,
   description: TaskTable.description,
   status: TaskTable.status,
   priority: TaskTable.priority,
   dueDate: TaskTable.dueDate,
   teamId: TaskTable.teamId,
   assignedTo: TaskTable.assignedTo,
}

// tasks.teamId is text, teams.id is uuid.
const taskOfTeam = sql`${TaskTable.teamId} = ${TeamTable.id}::text`

/** The user's own tasks (not team tasks). */
export const getPersonalTasks = (userId: string) =>
   db
      .select(taskColumns)
      .from(UserTaskTable)
      .innerJoin(TaskTable, eq(UserTaskTable.taskId, TaskTable.id))
      .where(and(eq(UserTaskTable.userId, userId), isNull(TaskTable.teamId)))

/** Every task of a team. Check membership first. */
export const getTeamTasks = (teamId: string) => db.select(taskColumns).from(TaskTable).where(eq(TaskTable.teamId, teamId))

/** Tasks of all the user's teams, with the team name. */
export const getTasksOfMyTeams = (userId: string) =>
   db
      .select({ ...taskColumns, teamName: TeamTable.name })
      .from(UserTeamTable)
      .innerJoin(TeamTable, eq(UserTeamTable.teamId, TeamTable.id))
      .innerJoin(TaskTable, taskOfTeam)
      .where(eq(UserTeamTable.userId, userId))

/** The user's teams with member count and open/total task counts, by name. */
export const getMyTeamsWithCounts = (userId: string) =>
   db
      .select({
         id: TeamTable.id,
         name: TeamTable.name,
         description: TeamTable.description,
         teamLeader: TeamTable.teamLeader,
         open: sql<number>`count(${TaskTable.id}) filter (where ${TaskTable.status} is distinct from 'COMPLETED')`.mapWith(Number),
         total: sql<number>`count(${TaskTable.id})`.mapWith(Number),
         members: sql<number>`(select count(*) from ${UserTeamTable} m where m."teamId" = ${TeamTable.id})`.mapWith(Number),
      })
      .from(UserTeamTable)
      .innerJoin(TeamTable, eq(UserTeamTable.teamId, TeamTable.id))
      .leftJoin(TaskTable, taskOfTeam)
      .where(eq(UserTeamTable.userId, userId))
      .groupBy(TeamTable.id)
      .orderBy(asc(TeamTable.name))
