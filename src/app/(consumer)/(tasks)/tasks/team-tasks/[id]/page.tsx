import { notFound, redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { getSessionUserId } from '../../../../../../../lib/session'
import { db } from '@/drizzle/db'
import { TaskTable, TeamTable } from '@/drizzle/schema'
import { isTeamMember, uuid } from '@/features/auth'
import TeamTaskSection from '@/components/custom/TeamTaskSection'

const TeamTask = async ({ params }: { params: Promise<{ id: string }> }) => {
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')

   const id = uuid.safeParse((await params).id)
   // Not a member (or no such team): same answer, so team ids can't be probed.
   if (!id.success || !(await isTeamMember(userId, id.data))) notFound()

   const [team] = await db.select().from(TeamTable).where(eq(TeamTable.id, id.data))
   if (!team) notFound()
   // Every task of the team, whoever created it (it used to show only the viewer's own).
   const teamTasks = await db.select().from(TaskTable).where(eq(TaskTable.teamId, id.data))

   return <TeamTaskSection teamTasks={teamTasks} team={team} />
}

export default TeamTask
