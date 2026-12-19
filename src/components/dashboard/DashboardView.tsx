'use client'

import { AlarmClock, CalendarRange, CheckCircle2, CircleDashed, PartyPopper, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import EmptyState from '@/components/app/EmptyState'
import PageHeader from '@/components/app/PageHeader'
import NewTaskButton from '@/components/tasks/NewTaskButton'
import { DueChip, PriorityBadge } from '@/components/tasks/TaskBadges'
import { Skeleton } from '@/components/ui/skeleton'
import { useNow } from '@/app/hooks/useNow'
import {
   PRIORITY_LABEL,
   STATUS_LABEL,
   TASK_PRIORITIES,
   TASK_STATUSES,
   summarize,
   type TaskLike,
} from '@/features/tasks/model'
import { cn } from '@/lib/utils'

export type DashboardTask = TaskLike & { teamName: string | null }

const greeting = (now: Date) => {
   const h = now.getHours()
   return h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

const Tile = ({
   icon: Icon,
   label,
   value,
   hint,
   alert,
}: {
   icon: LucideIcon
   label: string
   value: number
   hint: string
   alert?: boolean
}) => (
   <div className={cn('rounded-xl border bg-card p-4', alert && 'border-destructive/40 bg-destructive-soft')}>
      <div className={cn('flex items-center gap-2 text-sm font-medium', alert ? 'text-destructive-soft-foreground' : 'text-muted-foreground')}>
         <Icon aria-hidden className='size-4' />
         {label}
      </div>
      <p className={cn('mt-2 text-3xl font-bold tabular-nums', alert && 'text-destructive-soft-foreground')}>{value}</p>
      <p className={cn('mt-1 text-xs', alert ? 'text-destructive-soft-foreground' : 'text-muted-foreground')}>{hint}</p>
   </div>
)

/** One labelled bar per category: the label and number carry the meaning, the bar only its size. */
const Bars = ({ title, rows, note }: { title: string; rows: { label: string; value: number }[]; note: string }) => {
   const max = Math.max(1, ...rows.map((r) => r.value))
   return (
      <figure className='grid gap-3'>
         <figcaption>
            <span className='font-semibold'>{title}</span>
            <span className='block text-xs text-muted-foreground'>{note}</span>
         </figcaption>
         <ul className='grid gap-2.5' role='list'>
            {rows.map((r) => (
               <li key={r.label} className='grid gap-1'>
                  <div className='flex justify-between text-sm'>
                     <span>{r.label}</span>
                     <span className='font-semibold tabular-nums'>{r.value}</span>
                  </div>
                  <div className='h-2 rounded-full bg-muted' aria-hidden>
                     <div className='h-2 rounded-full bg-primary' style={{ width: `${(r.value / max) * 100}%` }} />
                  </div>
               </li>
            ))}
         </ul>
      </figure>
   )
}

const DashboardView = ({ tasks, firstName }: { tasks: DashboardTask[]; firstName: string | null }) => {
   const now = useNow()
   const name = firstName?.trim()

   if (!now) {
      return (
         <div aria-busy='true' aria-label='Loading dashboard'>
            <Skeleton className='mb-6 h-9 w-64' />
            <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
               {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className='h-28 rounded-xl' />
               ))}
            </div>
         </div>
      )
   }

   const s = summarize(tasks, now)
   const open = tasks.filter((t) => t.status !== 'COMPLETED')
   const header = (
      <PageHeader
         title={`${greeting(now)}${name ? `, ${name}` : ''}`}
         description={now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
         actions={<NewTaskButton />}
      />
   )

   if (tasks.length === 0) {
      return (
         <>
            {header}
            <EmptyState icon={CircleDashed} title='Nothing planned yet' action={<NewTaskButton label='Add your first task' />}>
               Add a task and this page shows what&apos;s due, what&apos;s late and how far along you are.
            </EmptyState>
         </>
      )
   }

   const shown = s.attention.slice(0, 8)
   const byId = new Map(tasks.map((t) => [t.id, t]))

   return (
      <>
         {header}
         <section aria-label='Summary' className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
            <Tile icon={CircleDashed} label='Open' value={s.open} hint={`of ${s.total} tasks`} />
            <Tile icon={CalendarRange} label='Due this week' value={s.dueThisWeek} hint={s.dueToday > 0 ? `${s.dueToday} due today` : 'Next 7 days'} />
            <Tile icon={AlarmClock} label='Overdue' value={s.overdue} hint={s.overdue > 0 ? 'Past their due date' : 'All on time'} alert={s.overdue > 0} />
            <Tile icon={CheckCircle2} label='Done' value={s.completed} hint={s.total > 0 ? `${Math.round((s.completed / s.total) * 100)}% of all tasks` : '—'} />
         </section>

         <div className='mt-8 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'>
            <section aria-labelledby='attention' className='rounded-xl border bg-card p-4 md:p-5'>
               <h2 id='attention' className='font-semibold'>
                  Needs attention
               </h2>
               <p className='text-xs text-muted-foreground'>Open tasks that are late or due in the next 7 days</p>
               {shown.length === 0 ? (
                  <div className='flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground'>
                     <PartyPopper aria-hidden className='size-6 text-primary' />
                     Nothing urgent. Enjoy the calm.
                  </div>
               ) : (
                  <ul className='mt-3 divide-y' role='list'>
                     {shown.map((t) => {
                        const task = byId.get(t.id)
                        const href = t.teamId ? `/tasks/team-tasks/${t.teamId}` : '/tasks'
                        return (
                           <li key={t.id}>
                              <Link
                                 href={href}
                                 className='-mx-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md px-2 py-3 hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
                              >
                                 <span className='min-w-0 flex-1 basis-48'>
                                    <span className='block font-medium wrap-break-word'>{t.title}</span>
                                    <span className='block text-xs text-muted-foreground'>
                                       {task?.teamName ? `Team · ${task.teamName}` : 'Personal'}
                                    </span>
                                 </span>
                                 <span className='flex flex-wrap gap-1.5'>
                                    <DueChip dueDate={t.dueDate} done={false} />
                                    <PriorityBadge priority={t.priority ?? 'MEDIUM'} />
                                 </span>
                              </Link>
                           </li>
                        )
                     })}
                  </ul>
               )}
               {s.attention.length > shown.length ? (
                  <p className='mt-2 text-sm text-muted-foreground'>
                     And {s.attention.length - shown.length} more.{' '}
                     <Link href='/tasks' className='font-medium text-primary underline underline-offset-4'>
                        See all tasks
                     </Link>
                  </p>
               ) : null}
            </section>

            <section aria-label='Breakdown' className='grid content-start gap-6 rounded-xl border bg-card p-4 md:p-5'>
               <Bars
                  title='By status'
                  note='All tasks'
                  rows={TASK_STATUSES.map((st) => ({ label: STATUS_LABEL[st], value: s.byStatus[st] }))}
               />
               <Bars
                  title='Open tasks by priority'
                  note={`${open.length} open`}
                  rows={[...TASK_PRIORITIES].reverse().map((p) => ({
                     label: PRIORITY_LABEL[p],
                     value: open.filter((t) => (t.priority ?? 'MEDIUM') === p).length,
                  }))}
               />
            </section>
         </div>
      </>
   )
}

export default DashboardView
