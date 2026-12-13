// Display labels and pure date/summary logic for tasks. No I/O: safe on server and client.
import { differenceInCalendarDays } from 'date-fns'

export const TASK_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'] as const
export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export const STATUS_LABEL: Record<TaskStatus, string> = {
   PENDING: 'To do',
   IN_PROGRESS: 'In progress',
   COMPLETED: 'Done',
}
export const PRIORITY_LABEL: Record<TaskPriority, string> = {
   LOW: 'Low',
   MEDIUM: 'Medium',
   HIGH: 'High',
}

/** The fields the task UI works with (dates may arrive as Date or ISO string). */
export type TaskLike = {
   id: string
   title: string
   status: TaskStatus | null
   priority: TaskPriority | null
   dueDate: Date | string | null
   teamId: string | null
}

export type DueKind = 'none' | 'overdue' | 'today' | 'soon' | 'later'
/** Days until due counts calendar days in the viewer's time zone: a task due today is not overdue. */
export const dueInfo = (dueDate: Date | string | null | undefined, now: Date): { kind: DueKind; days: number } => {
   if (!dueDate) return { kind: 'none', days: 0 }
   const days = differenceInCalendarDays(new Date(dueDate), now)
   if (days < 0) return { kind: 'overdue', days }
   if (days === 0) return { kind: 'today', days }
   if (days <= 7) return { kind: 'soon', days }
   return { kind: 'later', days }
}

export const dueLabel = (dueDate: Date | string | null | undefined, now: Date) => {
   const { kind, days } = dueInfo(dueDate, now)
   if (kind === 'none') return 'No due date'
   if (kind === 'today') return 'Due today'
   if (kind === 'overdue') return days === -1 ? 'Overdue since yesterday' : `Overdue by ${-days} days`
   if (days === 1) return 'Due tomorrow'
   return `Due ${formatDay(new Date(dueDate!))}`
}

export const formatDay = (date: Date) =>
   date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

/** `yyyy-mm-dd` for <input type="date"> in local time. */
export const toDateInputValue = (date: Date | string | null | undefined) => {
   if (!date) return ''
   const d = new Date(date)
   const pad = (n: number) => String(n).padStart(2, '0')
   return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Local midnight of a `yyyy-mm-dd` value (a due *day*), or null when empty/invalid. */
export const fromDateInputValue = (value: string) => {
   const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
   if (!match) return null
   const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
   return Number.isNaN(date.getTime()) ? null : date
}

export const TASK_FILTERS = [
   { value: 'all', label: 'All' },
   { value: 'pending', label: STATUS_LABEL.PENDING },
   { value: 'in-progress', label: STATUS_LABEL.IN_PROGRESS },
   { value: 'completed', label: STATUS_LABEL.COMPLETED },
   { value: 'high', label: 'High priority' },
   { value: 'medium', label: 'Medium priority' },
   { value: 'low', label: 'Low priority' },
] as const
export type TaskFilter = (typeof TASK_FILTERS)[number]['value']

/** Unknown or missing values mean "all", so an old or hand-edited URL still shows the list. */
export const parseFilter = (value: unknown): TaskFilter =>
   TASK_FILTERS.find((f) => f.value === value)?.value ?? 'all'

export const matchesFilter = (task: Pick<TaskLike, 'status' | 'priority'>, filter: TaskFilter) => {
   switch (filter) {
      case 'all':
         return true
      case 'pending':
         return (task.status ?? 'PENDING') === 'PENDING'
      case 'in-progress':
         return task.status === 'IN_PROGRESS'
      case 'completed':
         return task.status === 'COMPLETED'
      case 'high':
      case 'medium':
      case 'low':
         return (task.priority ?? 'MEDIUM') === filter.toUpperCase()
   }
}

/** Open tasks first; then earliest due date (no date last), higher priority, title. */
export const compareTasks = (a: TaskLike, b: TaskLike) => {
   const done = (t: TaskLike) => (t.status === 'COMPLETED' ? 1 : 0)
   const due = (t: TaskLike) => (t.dueDate ? new Date(t.dueDate).getTime() : Number.POSITIVE_INFINITY)
   const rank: Record<TaskPriority, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 }
   return (
      done(a) - done(b) ||
      (due(a) === due(b) ? 0 : due(a) < due(b) ? -1 : 1) ||
      rank[a.priority ?? 'MEDIUM'] - rank[b.priority ?? 'MEDIUM'] ||
      a.title.localeCompare(b.title)
   )
}

export type TaskSummary = {
   open: number
   overdue: number
   dueToday: number
   dueThisWeek: number
   completed: number
   total: number
   byStatus: Record<TaskStatus, number>
   byPriority: Record<TaskPriority, number>
   /** Open tasks that are overdue or due within 7 days, most urgent first. */
   attention: TaskLike[]
}

export const summarize = (tasks: TaskLike[], now: Date): TaskSummary => {
   const byStatus: Record<TaskStatus, number> = { PENDING: 0, IN_PROGRESS: 0, COMPLETED: 0 }
   const byPriority: Record<TaskPriority, number> = { LOW: 0, MEDIUM: 0, HIGH: 0 }
   const attention: { task: TaskLike; days: number }[] = []
   let overdue = 0
   let dueToday = 0
   let dueThisWeek = 0

   for (const task of tasks) {
      const status = task.status ?? 'PENDING'
      byStatus[status] += 1
      byPriority[task.priority ?? 'MEDIUM'] += 1
      if (status === 'COMPLETED') continue
      const { kind, days } = dueInfo(task.dueDate, now)
      if (kind === 'overdue') overdue += 1
      if (kind === 'today') dueToday += 1
      if (kind === 'today' || kind === 'soon') dueThisWeek += 1
      if (kind === 'overdue' || kind === 'today' || kind === 'soon') attention.push({ task, days })
   }

   const rank: Record<TaskPriority, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 }
   attention.sort(
      (a, b) => a.days - b.days || rank[a.task.priority ?? 'MEDIUM'] - rank[b.task.priority ?? 'MEDIUM']
   )

   return {
      open: tasks.length - byStatus.COMPLETED,
      overdue,
      dueToday,
      dueThisWeek,
      completed: byStatus.COMPLETED,
      total: tasks.length,
      byStatus,
      byPriority,
      attention: attention.map((a) => a.task),
   }
}
