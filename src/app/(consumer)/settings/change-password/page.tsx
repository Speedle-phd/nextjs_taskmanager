import { eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { getSessionUserId } from '../../../../../lib/session'
import ChangePasswordForm from './ChangePasswordForm'

export default async function ChangePasswordPage() {
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')
   const [user] = await db.select({ password: UserTable.password }).from(UserTable).where(eq(UserTable.id, userId))
   if (!user) redirect('/login')

   if (!user.password) {
      return (
         <div className='grid gap-1'>
            <p className='font-medium'>You log in with Pocket ID</p>
            <p className='text-sm text-muted-foreground'>
               Your account has no password in this app, so there is nothing to change here.
            </p>
         </div>
      )
   }
   return <ChangePasswordForm />
}
