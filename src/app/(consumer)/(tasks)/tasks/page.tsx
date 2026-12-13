import type { Metadata } from 'next'
import { ChevronRight, Users } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import PageHeader from '@/components/app/PageHeader'
import NewTaskButton from '@/components/tasks/NewTaskButton'
import TaskBoard from '@/components/tasks/TaskBoard'
import { parseFilter } from '@/features/tasks/model'
import { getMyTeamsWithCounts, getPersonalTasks } from '@/features/tasks/queries'
import { getSessionUserId } from '../../../../../lib/session'

export const metadata: Metadata = { title: 'Tasks' }

export default async function Tasks({ searchParams }: { searchParams: Promise<{ filter?: string | string[] }> }) {
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')
   const filter = parseFilter((await searchParams).filter)
   const [tasks, teams] = await Promise.all([getPersonalTasks(userId), getMyTeamsWithCounts(userId)])

   return (
      <>
         <PageHeader title='Tasks' description='Your personal to-dos. Team tasks live with their team.' actions={<NewTaskButton />} />
         <TaskBoard tasks={tasks} filter={filter} basePath='/tasks' label='Personal tasks' />

         <section aria-labelledby='team-tasks' className='mt-12'>
            <h2 id='team-tasks' className='mb-3 text-lg font-semibold'>
               Team tasks
            </h2>
            {teams.length === 0 ? (
               <p className='text-sm text-muted-foreground'>
                  You&apos;re not in a team yet.{' '}
                  <Link href='/teams' className='font-medium text-primary underline underline-offset-4'>
                     Create or join one
                  </Link>{' '}
                  to share tasks.
               </p>
            ) : (
               <ul className='auto-grid' role='list'>
                  {teams.map((team) => (
                     <li key={team.id} className='grid'>
                        <Link
                           href={`/tasks/team-tasks/${team.id}`}
                           className='group flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
                        >
                           <span className='grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground group-hover:bg-card'>
                              <Users aria-hidden className='size-5' />
                           </span>
                           <span className='min-w-0 flex-1'>
                              <span className='block font-semibold break-words'>{team.name}</span>
                              <span className='block text-sm text-muted-foreground'>
                                 {team.open === 0 ? 'No open tasks' : `${team.open} open ${team.open === 1 ? 'task' : 'tasks'}`}
                              </span>
                           </span>
                           <ChevronRight aria-hidden className='size-5 text-muted-foreground' />
                        </Link>
                     </li>
                  ))}
               </ul>
            )}
         </section>
      </>
   )
}
