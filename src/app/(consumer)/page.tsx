import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import NotVerified from '@/components/custom/NotVerified'
import DashboardView from '@/components/dashboard/DashboardView'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { getPersonalTasks, getTasksOfMyTeams } from '@/features/tasks/queries'
import { getSessionUserId } from '../../../lib/session'

export default async function Home({ searchParams }: { searchParams: Promise<{ verification?: string }> }) {
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')

   const [user] = await db
      .select({ email: UserTable.email, verified: UserTable.verified, fname: UserTable.fname })
      .from(UserTable)
      .where(eq(UserTable.id, userId))
   if (!user) redirect('/login')

   if (!user.verified) {
      const { verification } = await searchParams
      return <NotVerified email={user.email} linkFailed={verification === 'failed'} />
   }

   const [personal, team] = await Promise.all([getPersonalTasks(userId), getTasksOfMyTeams(userId)])
   const tasks = [...personal.map((t) => ({ ...t, teamName: null })), ...team]
   return <DashboardView tasks={tasks} firstName={user.fname} />
}
