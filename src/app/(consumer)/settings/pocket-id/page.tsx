import { eq } from 'drizzle-orm'
import { CircleCheck } from 'lucide-react'
import { redirect } from 'next/navigation'
import { errorClass } from '@/components/app/fieldStyles'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { CONNECT_ERRORS, errorMessage } from '@/features/oidc/messages'
import { oidcClient } from '@/features/oidc/server'
import { getSessionUserId } from '../../../../../lib/session'
import ConnectForm from './ConnectForm'

// Never prerendered: the Docker build runs without the Pocket ID settings.
export const dynamic = 'force-dynamic'

export default async function PocketIdPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
   if (!oidcClient) redirect('/settings')
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')
   const [user] = await db.select({ oidcSubject: UserTable.oidcSubject }).from(UserTable).where(eq(UserTable.id, userId))
   if (!user) redirect('/login')

   const error = errorMessage(CONNECT_ERRORS, (await searchParams).error)
   return (
      <div className='grid gap-5'>
         {error ? (
            <p role='alert' className={errorClass}>
               {error}
            </p>
         ) : null}
         {user.oidcSubject ? (
            <div className='flex items-start gap-3'>
               <CircleCheck aria-hidden className='mt-0.5 size-5 shrink-0 text-success' />
               <div>
                  <p className='font-medium'>Connected</p>
                  <p className='mt-1 text-sm text-muted-foreground'>You can log in to this account with Pocket ID.</p>
               </div>
            </div>
         ) : (
            <ConnectForm />
         )}
      </div>
   )
}
