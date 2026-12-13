import { ClipboardCheck, SearchX } from 'lucide-react'
import Link from 'next/link'
import EmptyState from '@/components/app/EmptyState'
import { TASK_FILTERS, compareTasks, matchesFilter, type TaskFilter } from '@/features/tasks/model'
import { cn } from '@/lib/utils'
import NewTaskButton from './NewTaskButton'
import TaskCard, { type TaskCardData } from './TaskCard'

type Props = {
   tasks: TaskCardData[]
   filter: TaskFilter
   /** Page the filter links point to. */
   basePath: string
   teamId?: string
   label: string
}

/** Filter chips (plain links, so filters survive reloads and work without JS) plus the sorted task grid. */
const TaskBoard = ({ tasks, filter, basePath, teamId, label }: Props) => {
   const shown = tasks.filter((t) => matchesFilter(t, filter)).sort(compareTasks)

   return (
      <section aria-label={label} className='grid gap-4'>
         <nav aria-label='Filter tasks' className='-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0'>
            <ul className='flex w-max gap-2 md:w-auto md:flex-wrap'>
               {TASK_FILTERS.map(({ value, label: chip }) => {
                  const count = tasks.filter((t) => matchesFilter(t, value)).length
                  const current = value === filter
                  return (
                     <li key={value}>
                        <Link
                           href={value === 'all' ? basePath : `${basePath}?filter=${value}`}
                           aria-current={current ? 'page' : undefined}
                           scroll={false}
                           className={cn(
                              'inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                              current
                                 ? 'border-primary bg-primary text-primary-foreground'
                                 : 'bg-card hover:bg-accent hover:text-accent-foreground'
                           )}
                        >
                           {chip}
                           <span className={cn('tabular-nums', !current && 'text-muted-foreground')}>{count}</span>
                        </Link>
                     </li>
                  )
               })}
            </ul>
         </nav>

         {tasks.length === 0 ? (
            <EmptyState
               icon={ClipboardCheck}
               title='No tasks yet'
               action={<NewTaskButton teamId={teamId} label='Add the first task' />}
            >
               {teamId ? 'Tasks you add here are shared with the whole team.' : 'Plan your day here instead of on paper.'}
            </EmptyState>
         ) : shown.length === 0 ? (
            <EmptyState icon={SearchX} title='Nothing matches this filter'>
               <Link href={basePath} className='font-medium text-primary underline underline-offset-4'>
                  Show all tasks
               </Link>
            </EmptyState>
         ) : (
            <ul className='auto-grid' role='list'>
               {shown.map((task) => (
                  <li key={task.id} className='grid'>
                     <TaskCard task={task} />
                  </li>
               ))}
            </ul>
         )}
      </section>
   )
}

export default TaskBoard
