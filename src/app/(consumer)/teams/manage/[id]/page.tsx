import { notFound, redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { db } from '@/drizzle/db'
import { TeamTable, UserTable, UserTeamTable } from '@/drizzle/schema'
import { isTeamMember, publicUserColumns, uuid } from '@/features/auth'
import SingleTeamInfo from '@/components/custom/SingleTeamInfo'
import { getSessionUserId } from '../../../../../../lib/session'

const ManageSingleTeam = async ({ params }: { params: Promise<{ id: string }> }) => {
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')

   const teamId = uuid.safeParse((await params).id)
   // Not a member (or no such team): same answer, so team ids can't be probed.
   if (!teamId.success || !(await isTeamMember(userId, teamId.data))) notFound()

   const [team] = await db.select().from(TeamTable).where(eq(TeamTable.id, teamId.data))
   if (!team) notFound()

   // Public fields only: this list is sent to the browser (it used to include password hashes).
   const members = await db
      .select(publicUserColumns)
      .from(UserTeamTable)
      .innerJoin(UserTable, eq(UserTeamTable.userId, UserTable.id))
      .where(eq(UserTeamTable.teamId, team.id))

   const leader = members.find((member) => member.id === team.teamLeader)
   const teamLeaderName = !leader
      ? 'Unknown'
      : leader.fname || leader.lname
        ? `${leader.fname ?? ''} ${leader.lname ?? ''}`.trim()
        : leader.email

   return <SingleTeamInfo team={team} teamLeaderName={teamLeaderName} members={members} userId={userId} />
}

export default ManageSingleTeam
