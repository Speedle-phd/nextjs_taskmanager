import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/drizzle/db'
import { TeamTable, UserTable, UserTeamTable } from '@/drizzle/schema'
import { isTeamMember, publicUserColumns, uuid } from '@/features/auth'
import TeamDetail from '@/components/teams/TeamDetail'
import { getSessionUserId } from '../../../../../../lib/session'

export const metadata: Metadata = { title: 'Team' }

const ManageSingleTeam = async ({ params }: { params: Promise<{ id: string }> }) => {
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')

   const teamId = uuid.safeParse((await params).id)
   // Not a member (or no such team): same answer, so team ids can't be probed.
   if (!teamId.success || !(await isTeamMember(userId, teamId.data))) notFound()

   const [team] = await db
      .select({ id: TeamTable.id, name: TeamTable.name, description: TeamTable.description, teamLeader: TeamTable.teamLeader })
      .from(TeamTable)
      .where(eq(TeamTable.id, teamId.data))
   if (!team) notFound()

   // Public fields only: this list is sent to the browser.
   const members = await db
      .select(publicUserColumns)
      .from(UserTeamTable)
      .innerJoin(UserTable, eq(UserTeamTable.userId, UserTable.id))
      .where(eq(UserTeamTable.teamId, team.id))

   return <TeamDetail team={team} members={members} userId={userId} />
}

export default ManageSingleTeam
