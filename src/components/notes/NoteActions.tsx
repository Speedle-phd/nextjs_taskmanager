'use client'

import { Plus, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { toast } from 'react-toastify'
import Dialog from '@/components/app/Dialog'
import { fieldClass, fieldErrorClass, labelClass } from '@/components/app/fieldStyles'
import { Button } from '@/components/ui/button'
import { PRIORITY_LABEL, TASK_PRIORITIES, fromDateInputValue, type TaskPriority } from '@/features/tasks/model'
import { cn } from '@/lib/utils'
import { NOTE_CLASS } from './noteStyles'

const send = async (method: string, body: unknown) => {
   const res = await fetch('/api/v1/sticky-notes', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
   })
   if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      throw new Error(typeof data.error === 'string' ? data.error : 'Something went wrong.')
   }
}

const NoteDialog = ({ onClose }: { onClose: () => void }) => {
   const router = useRouter()
   const ids = { text: useId(), due: useId() }
   const [title, setTitle] = useState('')
   const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
   const [due, setDue] = useState('')
   const [error, setError] = useState<string | null>(null)
   const [pending, setPending] = useState(false)

   const onSubmit = async (e: React.FormEvent) => {
      e.preventDefault()
      if (!title.trim()) {
         setError('Write something on the note.')
         document.getElementById(ids.text)?.focus()
         return
      }
      setPending(true)
      try {
         await send('POST', { title: title.trim(), priority, dueDate: fromDateInputValue(due)?.toISOString() ?? null })
         toast.success('Note added')
         router.refresh()
         onClose()
      } catch (err) {
         toast.error(err instanceof Error ? err.message : 'Could not add the note.')
      } finally {
         setPending(false)
      }
   }

   return (
      <Dialog title='New note' onClose={onClose}>
         <form onSubmit={onSubmit} noValidate className='grid gap-4'>
            <div className='grid gap-1.5'>
               <label htmlFor={ids.text} className={labelClass}>
                  Note
               </label>
               <textarea
                  id={ids.text}
                  data-autofocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={200}
                  rows={3}
                  className={cn(fieldClass, 'font-hand text-xl md:text-xl')}
                  aria-invalid={!!error}
                  aria-describedby={error ? `${ids.text}-error` : undefined}
               />
               {error ? (
                  <p id={`${ids.text}-error`} className={fieldErrorClass}>
                     {error}
                  </p>
               ) : null}
            </div>
            <fieldset className='grid gap-1.5'>
               <legend className={cn(labelClass, 'mb-1.5')}>Colour (priority)</legend>
               <div className='flex flex-wrap gap-2'>
                  {TASK_PRIORITIES.map((p) => (
                     <label
                        key={p}
                        className={cn(
                           'flex min-h-10 cursor-pointer items-center gap-2 rounded-md border-2 px-3 text-sm font-medium text-note-foreground',
                           NOTE_CLASS[p],
                           priority === p ? 'border-foreground' : 'border-transparent'
                        )}
                     >
                        <input
                           type='radio'
                           name='priority'
                           value={p}
                           checked={priority === p}
                           onChange={() => setPriority(p)}
                           className='accent-current'
                        />
                        {PRIORITY_LABEL[p]}
                     </label>
                  ))}
               </div>
            </fieldset>
            <div className='grid gap-1.5'>
               <label htmlFor={ids.due} className={labelClass}>
                  Due date <span className='font-normal text-muted-foreground'>(optional)</span>
               </label>
               <input id={ids.due} type='date' value={due} onChange={(e) => setDue(e.target.value)} className={cn(fieldClass, 'w-auto')} />
            </div>
            <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
               <Button type='button' variant='outline' onClick={onClose}>
                  Cancel
               </Button>
               <Button type='submit' disabled={pending}>
                  {pending ? 'Saving…' : 'Add note'}
               </Button>
            </div>
         </form>
      </Dialog>
   )
}

export const AddNoteButton = ({ label = 'New note' }: { label?: string }) => {
   const [open, setOpen] = useState(false)
   return (
      <>
         <Button onClick={() => setOpen(true)}>
            <Plus aria-hidden /> {label}
         </Button>
         {open ? <NoteDialog onClose={() => setOpen(false)} /> : null}
      </>
   )
}

export const DeleteNoteButton = ({ id, title }: { id: string; title: string }) => {
   const router = useRouter()
   const [pending, setPending] = useState(false)
   const onClick = async () => {
      setPending(true)
      try {
         await send('DELETE', { id })
         toast.success('Note removed')
         router.refresh()
      } catch (err) {
         toast.error(err instanceof Error ? err.message : 'Could not remove the note.')
         setPending(false)
      }
   }
   return (
      <button
         type='button'
         onClick={onClick}
         disabled={pending}
         className='-m-2 grid size-11 shrink-0 place-items-center rounded-full text-note-foreground/70 hover:text-note-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60'
      >
         <X aria-hidden className='size-5' />
         <span className='sr-only'>Remove note “{title}”</span>
      </button>
   )
}
