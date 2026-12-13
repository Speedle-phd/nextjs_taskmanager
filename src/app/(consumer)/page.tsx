import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import NotVerified from '@/components/custom/NotVerified'
import Homepage from '@/components/custom/routes/Home'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { getSessionUserId } from '../../../lib/session'

export default async function Home({ searchParams }: { searchParams: Promise<{ verification?: string }> }) {
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')

   const [user] = await db
      .select({ email: UserTable.email, verified: UserTable.verified })
      .from(UserTable)
      .where(eq(UserTable.id, userId))
   if (!user) redirect('/login')

   if (user.verified) return <Homepage />

   const { verification } = await searchParams
   return <NotVerified email={user.email} linkFailed={verification === 'failed'} />
}
