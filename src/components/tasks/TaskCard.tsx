'use client'

import { Check, MoreHorizontal, Pencil, Trash2, UserPlus, Users } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import ConfirmDialog from '@/components/app/ConfirmDialog'
import { Button } from '@/components/ui/button'
import {
   DropdownMenu,
   DropdownMenuContent,
   DropdownMenuItem,
   DropdownMenuSeparator,
   DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { deleteTask, updateTask } from '@/features/tasks/api'
import { STATUS_LABEL, TASK_STATUSES, type TaskPriority, type TaskStatus } from '@/features/tasks/model'
import { cn } from '@/lib/utils'
import AssignDialog from './AssignDialog'
import { DueChip, PriorityBadge, STATUS_CLASS } from './TaskBadges'
import TaskFormDialog from './TaskFormDialog'
import { useTaskAction } from './useTaskAction'

export type TaskCardData = {
   id: string
   title: string
   description: string | null
   status: TaskStatus | null
   priority: TaskPriority | null
   dueDate: Date | string | null
   teamId: string | null
   assignedTo: string[] | null
}

type Open = 'edit' | 'assign' | 'delete' | null

const TaskCard = ({ task }: { task: TaskCardData }) => {
   const status = task.status ?? 'PENDING'
   const priority = task.priority ?? 'MEDIUM'
   const done = status === 'COMPLETED'
   const statusId = useId()
   const [open, setOpen] = useState<Open>(null)
   const { run, pending } = useTaskAction()
   const menuButton = useRef<HTMLButtonElement>(null)
   const close = () => setOpen(null)

   const setStatus = (next: TaskStatus) =>
      run(() => updateTask(task.id, { status: next }), `Marked as ${STATUS_LABEL[next].toLowerCase()}`)

   return (
      <article
         className={cn(
            'flex flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-xs',
            pending && 'opacity-70'
         )}
         aria-busy={pending}
      >
         <div className='flex items-start gap-2'>
            <button
               type='button'
               aria-pressed={done}
               disabled={pending}
               onClick={() => setStatus(done ? 'PENDING' : 'COMPLETED')}
               className='-m-2 grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
            >
               <span
                  className={cn(
                     'grid size-6 place-items-center rounded-full border-2 transition-colors duration-150',
                     done ? 'border-success bg-success text-success-foreground' : 'border-input hover:border-primary'
                  )}
               >
                  <Check aria-hidden className={cn('size-4', !done && 'invisible')} strokeWidth={3} />
               </span>
               <span className='sr-only'>Done: {task.title}</span>
            </button>

            <div className='min-w-0 flex-1 pt-0.5'>
               <h3 className={cn('font-semibold leading-snug break-words', done && 'text-muted-foreground line-through')}>
                  {task.title}
               </h3>
               {task.description ? (
                  <p className='mt-1 line-clamp-3 text-sm whitespace-pre-line break-words text-muted-foreground'>
                     {task.description}
                  </p>
               ) : null}
            </div>

            <DropdownMenu>
               <DropdownMenuTrigger asChild>
                  <Button ref={menuButton} variant='ghost' size='icon' className='-mr-2 -mt-1 shrink-0'>
                     <MoreHorizontal aria-hidden />
                     <span className='sr-only'>Actions for {task.title}</span>
                  </Button>
               </DropdownMenuTrigger>
               <DropdownMenuContent align='end'>
                  <DropdownMenuItem onSelect={() => setOpen('edit')}>
                     <Pencil aria-hidden /> Edit
                  </DropdownMenuItem>
                  {task.teamId ? (
                     <DropdownMenuItem onSelect={() => setOpen('assign')}>
                        <UserPlus aria-hidden /> Assign people
                     </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant='destructive' onSelect={() => setOpen('delete')}>
                     <Trash2 aria-hidden /> Delete
                  </DropdownMenuItem>
               </DropdownMenuContent>
            </DropdownMenu>
         </div>

         <div className='flex flex-wrap gap-1.5'>
            <PriorityBadge priority={priority} />
            <DueChip dueDate={task.dueDate} done={done} />
         </div>

         {task.teamId ? (
            <p className='flex items-start gap-1.5 text-xs text-muted-foreground'>
               <Users aria-hidden className='mt-px size-3.5 shrink-0' />
               <span className='min-w-0 break-words'>
                  {task.assignedTo && task.assignedTo.length > 0 ? task.assignedTo.join(', ') : 'Nobody assigned'}
               </span>
            </p>
         ) : null}

         <div className='mt-auto flex items-center gap-2 border-t pt-3'>
            <label htmlFor={statusId} className='text-xs font-medium text-muted-foreground'>
               Status
            </label>
            <select
               id={statusId}
               value={status}
               disabled={pending}
               onChange={(e) => setStatus(e.target.value as TaskStatus)}
               className={cn(
                  'h-8 w-auto cursor-pointer rounded-full border-0 px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  STATUS_CLASS[status]
               )}
            >
               {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                     {STATUS_LABEL[s]}
                  </option>
               ))}
            </select>
         </div>

         {open === 'edit' ? <TaskFormDialog task={task} onClose={close} returnFocusTo={menuButton} /> : null}
         {open === 'assign' && task.teamId ? (
            <AssignDialog taskId={task.id} teamId={task.teamId} assignedTo={task.assignedTo ?? []} onClose={close} returnFocusTo={menuButton} />
         ) : null}
         {open === 'delete' ? (
            <ConfirmDialog
               title='Delete task?'
               description={<>“{task.title}” will be deleted for good.</>}
               confirmLabel='Delete task'
               pending={pending}
               onConfirm={async () => {
                  if (await run(() => deleteTask(task.id), 'Task deleted')) close()
               }}
               onClose={close}
               returnFocusTo={menuButton}
            />
         ) : null}
      </article>
   )
}

export default TaskCard
