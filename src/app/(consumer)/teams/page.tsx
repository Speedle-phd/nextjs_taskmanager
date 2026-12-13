import type { Metadata } from 'next'
import { ChevronRight, Crown, Users } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import EmptyState from '@/components/app/EmptyState'
import PageHeader from '@/components/app/PageHeader'
import CreateTeamButton from '@/components/teams/CreateTeamButton'
import { getMyTeamsWithCounts } from '@/features/tasks/queries'
import { getSessionUserId } from '../../../../lib/session'

export const metadata: Metadata = { title: 'Teams' }

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export default async function TeamsPage() {
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')
   const teams = await getMyTeamsWithCounts(userId)

   return (
      <>
         <PageHeader title='Teams' description='Share tasks with the people you work with.' actions={<CreateTeamButton />} />
         {teams.length === 0 ? (
            <EmptyState icon={Users} title='No teams yet' action={<CreateTeamButton label='Create your first team' />}>
               Create a team and add people by email, or ask a team leader to add you.
            </EmptyState>
         ) : (
            <ul className='auto-grid' role='list'>
               {teams.map((team) => (
                  <li key={team.id} className='grid'>
                     <Link
                        href={`/teams/manage/${team.id}`}
                        className='group flex flex-col gap-3 rounded-xl border bg-card p-4 transition-colors duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
                     >
                        <span className='flex items-start gap-3'>
                           <span className='min-w-0 flex-1'>
                              <span className='block font-semibold break-words'>{team.name}</span>
                              {team.description ? (
                                 <span className='mt-1 line-clamp-2 block text-sm break-words text-muted-foreground'>
                                    {team.description}
                                 </span>
                              ) : null}
                           </span>
                           <ChevronRight aria-hidden className='size-5 shrink-0 text-muted-foreground' />
                        </span>
                        <span className='mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground'>
                           <span>{plural(team.members, 'member', 'members')}</span>
                           <span>{team.open === 0 ? 'No open tasks' : plural(team.open, 'open task', 'open tasks')}</span>
                           {team.teamLeader === userId ? (
                              <span className='inline-flex items-center gap-1 font-medium text-accent-foreground'>
                                 <Crown aria-hidden className='size-3.5' /> You lead this team
                              </span>
                           ) : null}
                        </span>
                     </Link>
                  </li>
               ))}
            </ul>
         )}
      </>
   )
}
