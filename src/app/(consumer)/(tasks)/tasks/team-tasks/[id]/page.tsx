import type { Metadata } from 'next'
import { ArrowLeft, Settings2 } from 'lucide-react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import PageHeader from '@/components/app/PageHeader'
import NewTaskButton from '@/components/tasks/NewTaskButton'
import TaskBoard from '@/components/tasks/TaskBoard'
import { Button } from '@/components/ui/button'
import { db } from '@/drizzle/db'
import { TeamTable } from '@/drizzle/schema'
import { isTeamMember, uuid } from '@/features/auth'
import { parseFilter } from '@/features/tasks/model'
import { getTeamTasks } from '@/features/tasks/queries'
import { getSessionUserId } from '../../../../../../../lib/session'

export const metadata: Metadata = { title: 'Team tasks' }

type Props = {
   params: Promise<{ id: string }>
   searchParams: Promise<{ filter?: string | string[] }>
}

const TeamTask = async ({ params, searchParams }: Props) => {
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')

   const id = uuid.safeParse((await params).id)
   // Not a member (or no such team): same answer, so team ids can't be probed.
   if (!id.success || !(await isTeamMember(userId, id.data))) notFound()

   const [team] = await db.select({ name: TeamTable.name }).from(TeamTable).where(eq(TeamTable.id, id.data))
   if (!team) notFound()
   const tasks = await getTeamTasks(id.data)
   const filter = parseFilter((await searchParams).filter)
   const basePath = `/tasks/team-tasks/${id.data}`

   return (
      <>
         <PageHeader
            eyebrow={
               <Link href='/tasks' className='inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground'>
                  <ArrowLeft aria-hidden className='size-4' /> Tasks
               </Link>
            }
            title={team.name}
            description='Shared with everyone in the team.'
            actions={
               <>
                  <Button variant='outline' asChild>
                     <Link href={`/teams/manage/${id.data}`}>
                        <Settings2 aria-hidden /> Team
                     </Link>
                  </Button>
                  <NewTaskButton teamId={id.data} />
               </>
            }
         />
         <TaskBoard tasks={tasks} filter={filter} basePath={basePath} teamId={id.data} label={`Tasks of ${team.name}`} />
      </>
   )
}

export default TeamTask
