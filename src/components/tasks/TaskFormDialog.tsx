'use client'

import { useId, useState } from 'react'
import Dialog from '@/components/app/Dialog'
import { fieldClass, fieldErrorClass, hintClass, labelClass } from '@/components/app/fieldStyles'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createTask, updateTask } from '@/features/tasks/api'
import {
   PRIORITY_LABEL,
   TASK_PRIORITIES,
   fromDateInputValue,
   toDateInputValue,
   type TaskPriority,
} from '@/features/tasks/model'
import { useTaskAction } from './useTaskAction'

export type EditableTask = {
   id: string
   title: string
   description: string | null
   dueDate: Date | string | null
   priority: TaskPriority | null
}

type Props = { onClose: () => void; returnFocusTo?: React.RefObject<HTMLElement | null> } & ({ task: EditableTask; teamId?: never } | { task?: never; teamId?: string })

type Errors = Partial<Record<'title' | 'description' | 'dueDate', string>>

/** Create a task (personal, or for `teamId`) or edit `task`. */
const TaskFormDialog = ({ onClose, task, teamId, returnFocusTo }: Props) => {
   const editing = !!task
   const ids = { title: useId(), description: useId(), due: useId(), priority: useId() }
   const [title, setTitle] = useState(task?.title ?? '')
   const [description, setDescription] = useState(task?.description ?? '')
   const [due, setDue] = useState(toDateInputValue(task?.dueDate))
   const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? 'MEDIUM')
   const [errors, setErrors] = useState<Errors>({})
   const { run, pending } = useTaskAction()

   const validate = (): Errors => {
      const next: Errors = {}
      if (!title.trim()) next.title = 'Give the task a title.'
      else if (title.trim().length > 200) next.title = 'Keep the title under 200 characters.'
      if (description.length > 5000) next.description = 'Keep the description under 5000 characters.'
      if (due && !fromDateInputValue(due)) next.dueDate = 'Enter a valid date.'
      return next
   }

   const onSubmit = async (e: React.FormEvent) => {
      e.preventDefault()
      const found = validate()
      setErrors(found)
      if (Object.keys(found).length > 0) {
         const first = found.title ? ids.title : found.description ? ids.description : ids.due
         document.getElementById(first)?.focus()
         return
      }
      const input = {
         title: title.trim(),
         description: description.trim(),
         dueDate: fromDateInputValue(due)?.toISOString() ?? null,
         priority,
      }
      const ok = await run(
         () => (editing ? updateTask(task.id, input) : createTask(input, teamId)),
         editing ? 'Task saved' : 'Task added'
      )
      if (ok) onClose()
   }

   const describedBy = (field: keyof Errors, hint?: string) =>
      [hint, errors[field] ? `${ids[field === 'dueDate' ? 'due' : field]}-error` : undefined].filter(Boolean).join(' ') ||
      undefined

   return (
      <Dialog title={editing ? 'Edit task' : 'New task'} onClose={onClose} returnFocusTo={returnFocusTo}>
         <form onSubmit={onSubmit} noValidate className='grid gap-4'>
            <div className='grid gap-1.5'>
               <label htmlFor={ids.title} className={labelClass}>
                  Title
               </label>
               <Input
                  id={ids.title}
                  data-autofocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  autoComplete='off'
                  aria-invalid={!!errors.title}
                  aria-describedby={describedBy('title')}
               />
               {errors.title ? (
                  <p id={`${ids.title}-error`} className={fieldErrorClass}>
                     {errors.title}
                  </p>
               ) : null}
            </div>

            <div className='grid gap-1.5'>
               <label htmlFor={ids.description} className={labelClass}>
                  Description <span className='font-normal text-muted-foreground'>(optional)</span>
               </label>
               <textarea
                  id={ids.description}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className={fieldClass}
                  aria-invalid={!!errors.description}
                  aria-describedby={describedBy('description')}
               />
               {errors.description ? (
                  <p id={`${ids.description}-error`} className={fieldErrorClass}>
                     {errors.description}
                  </p>
               ) : null}
            </div>

            <div className='grid gap-4 sm:grid-cols-2'>
               <div className='grid content-start gap-1.5'>
                  <label htmlFor={ids.due} className={labelClass}>
                     Due date <span className='font-normal text-muted-foreground'>(optional)</span>
                  </label>
                  <div className='flex gap-2'>
                     <input
                        id={ids.due}
                        type='date'
                        value={due}
                        onChange={(e) => setDue(e.target.value)}
                        className={fieldClass}
                        aria-invalid={!!errors.dueDate}
                        aria-describedby={describedBy('dueDate')}
                     />
                     {due ? (
                        <Button type='button' variant='ghost' className='h-auto' onClick={() => setDue('')}>
                           Clear
                        </Button>
                     ) : null}
                  </div>
                  {errors.dueDate ? (
                     <p id={`${ids.due}-error`} className={fieldErrorClass}>
                        {errors.dueDate}
                     </p>
                  ) : null}
               </div>
               <div className='grid content-start gap-1.5'>
                  <label htmlFor={ids.priority} className={labelClass}>
                     Priority
                  </label>
                  <select
                     id={ids.priority}
                     value={priority}
                     onChange={(e) => setPriority(e.target.value as TaskPriority)}
                     className={fieldClass}
                  >
                     {TASK_PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                           {PRIORITY_LABEL[p]}
                        </option>
                     ))}
                  </select>
               </div>
            </div>
            {teamId ? <p className={hintClass}>Everyone in the team can see and change this task.</p> : null}

            <div className='flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end'>
               <Button type='button' variant='outline' onClick={onClose}>
                  Cancel
               </Button>
               <Button type='submit' disabled={pending}>
                  {pending ? 'Saving…' : editing ? 'Save changes' : 'Add task'}
               </Button>
            </div>
         </form>
      </Dialog>
   )
}

export default TaskFormDialog
