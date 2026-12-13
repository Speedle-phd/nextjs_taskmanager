'use client'

import { CalendarClock } from 'lucide-react'
import { useNow } from '@/app/hooks/useNow'
import { cn } from '@/lib/utils'
import { PRIORITY_LABEL, STATUS_LABEL, dueInfo, dueLabel, formatDay, type TaskPriority, type TaskStatus } from '@/features/tasks/model'

const pill = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap'

export const STATUS_CLASS: Record<TaskStatus, string> = {
   PENDING: 'bg-status-pending text-status-pending-foreground',
   IN_PROGRESS: 'bg-status-progress text-status-progress-foreground',
   COMPLETED: 'bg-status-done text-status-done-foreground',
}
export const PRIORITY_CLASS: Record<TaskPriority, string> = {
   LOW: 'bg-priority-low text-priority-low-foreground',
   MEDIUM: 'bg-priority-medium text-priority-medium-foreground',
   HIGH: 'bg-priority-high text-priority-high-foreground',
}

export const StatusBadge = ({ status }: { status: TaskStatus }) => (
   <span className={cn(pill, STATUS_CLASS[status])}>{STATUS_LABEL[status]}</span>
)

export const PriorityBadge = ({ priority }: { priority: TaskPriority }) => (
   <span className={cn(pill, PRIORITY_CLASS[priority])}>{PRIORITY_LABEL[priority]} priority</span>
)

/** Relative due text ("Due today", "Overdue by 3 days"); rendered after mount in the viewer's time zone. */
export const DueChip = ({ dueDate, done }: { dueDate: Date | string | null; done: boolean }) => {
   const now = useNow()
   if (!dueDate) return null
   if (!now) return <span className={cn(pill, 'invisible')}>Due soon</span>
   const { kind } = dueInfo(dueDate, now)
   const urgent = !done && (kind === 'overdue' || kind === 'today')
   return (
      <span
         className={cn(
            pill,
            urgent ? 'bg-destructive-soft text-destructive-soft-foreground' : 'bg-muted text-muted-foreground'
         )}
      >
         <CalendarClock aria-hidden className='size-3.5' />
         {done ? `Due ${formatDay(new Date(dueDate))}` : dueLabel(dueDate, now)}
      </span>
   )
}
