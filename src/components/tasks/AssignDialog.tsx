'use client'

import { useEffect, useState } from 'react'
import Dialog from '@/components/app/Dialog'
import { errorClass } from '@/components/app/fieldStyles'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { PublicUser } from '@/features/auth'
import { assignTask } from '@/features/tasks/api'
import { useTaskAction } from './useTaskAction'

// Assignees are stored as display names (see /api/v1/team-task/assign).
const displayName = (m: PublicUser) => (!m.fname && !m.lname ? m.email : `${m.fname} ${m.lname}`)

type Props = {
   taskId: string
   teamId: string
   assignedTo: string[]
   onClose: () => void
   returnFocusTo?: React.RefObject<HTMLElement | null>
}

const AssignDialog = ({ taskId, teamId, assignedTo, onClose, returnFocusTo }: Props) => {
   const [members, setMembers] = useState<string[] | null>(null)
   const [loadError, setLoadError] = useState(false)
   const [selected, setSelected] = useState(() => new Set(assignedTo))
   const { run, pending } = useTaskAction()

   useEffect(() => {
      let active = true
      fetch(`/api/v1/team/members/${teamId}`)
         .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
         .then((data: { members: PublicUser[] }) => active && setMembers(data.members.map(displayName)))
         .catch(() => active && setLoadError(true))
      return () => {
         active = false
      }
   }, [teamId])

   const toggle = (name: string) =>
      setSelected((prev) => {
         const next = new Set(prev)
         if (next.has(name)) next.delete(name)
         else next.add(name)
         return next
      })

   const onSubmit = async (e: React.FormEvent) => {
      e.preventDefault()
      // Names of people who have since left the team are dropped (the server only accepts members).
      const chosen = [...selected].filter((name) => members?.includes(name))
      if (await run(() => assignTask(taskId, teamId, chosen), 'Assignees updated')) onClose()
   }

   return (
      <Dialog title='Assign task' description='Choose who works on this task.' onClose={onClose} returnFocusTo={returnFocusTo}>
         <form onSubmit={onSubmit} className='grid gap-4'>
            {loadError ? (
               <p role='alert' className={errorClass}>
                  Couldn&apos;t load the team members. Close this and try again.
               </p>
            ) : !members ? (
               <div className='grid gap-3' aria-busy='true' aria-label='Loading team members'>
                  <Skeleton className='h-6' />
                  <Skeleton className='h-6' />
                  <Skeleton className='h-6' />
               </div>
            ) : (
               <fieldset className='grid gap-1'>
                  <legend className='sr-only'>Team members</legend>
                  {members.map((name, i) => (
                     <label
                        key={name}
                        className='flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-accent'
                     >
                        <input
                           type='checkbox'
                           checked={selected.has(name)}
                           onChange={() => toggle(name)}
                           data-autofocus={i === 0 ? true : undefined}
                           className='size-4 accent-primary'
                        />
                        <span className='min-w-0 break-words'>{name}</span>
                     </label>
                  ))}
               </fieldset>
            )}
            <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
               <Button type='button' variant='outline' onClick={onClose}>
                  Cancel
               </Button>
               <Button type='submit' disabled={!members || pending}>
                  {pending ? 'Saving…' : 'Save'}
               </Button>
            </div>
         </form>
      </Dialog>
   )
}

export default AssignDialog
