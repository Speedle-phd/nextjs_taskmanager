'use client'

import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'
import { toast } from 'react-toastify'
import Dialog from '@/components/app/Dialog'
import { fieldClass, fieldErrorClass, labelClass } from '@/components/app/fieldStyles'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

type Props = {
   onClose: () => void
   /** Edit this team; without it a new team is created. */
   team?: { id: string; name: string; description: string | null }
}

const TeamFormDialog = ({ onClose, team }: Props) => {
   const router = useRouter()
   const nameId = useId()
   const descriptionId = useId()
   const [name, setName] = useState(team?.name ?? '')
   const [description, setDescription] = useState(team?.description ?? '')
   const [error, setError] = useState<string | null>(null)
   const [pending, setPending] = useState(false)

   const onSubmit = async (e: React.FormEvent) => {
      e.preventDefault()
      if (!name.trim()) {
         setError('Give the team a name.')
         document.getElementById(nameId)?.focus()
         return
      }
      setError(null)
      setPending(true)
      try {
         const res = await fetch('/api/v1/team', {
            method: team ? 'PATCH' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...(team && { teamId: team.id }), name: name.trim(), description: description.trim() }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Could not save the team.')
         toast.success(team ? 'Team saved' : 'Team created')
         onClose()
         if (!team && data.id) router.push(`/teams/manage/${data.id}`)
         else router.refresh()
      } catch (err) {
         toast.error(err instanceof Error ? err.message : 'Could not save the team.')
      } finally {
         setPending(false)
      }
   }

   return (
      <Dialog
         title={team ? 'Edit team' : 'Create a team'}
         description={team ? undefined : 'You lead the team and can add members afterwards.'}
         onClose={onClose}
      >
         <form onSubmit={onSubmit} noValidate className='grid gap-4'>
            <div className='grid gap-1.5'>
               <label htmlFor={nameId} className={labelClass}>
                  Name
               </label>
               <Input
                  id={nameId}
                  data-autofocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  autoComplete='off'
                  aria-invalid={!!error}
                  aria-describedby={error ? `${nameId}-error` : undefined}
               />
               {error ? (
                  <p id={`${nameId}-error`} className={fieldErrorClass}>
                     {error}
                  </p>
               ) : null}
            </div>
            <div className='grid gap-1.5'>
               <label htmlFor={descriptionId} className={labelClass}>
                  What is the team for? <span className='font-normal text-muted-foreground'>(optional)</span>
               </label>
               <textarea
                  id={descriptionId}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={2000}
                  rows={3}
                  className={fieldClass}
               />
            </div>
            <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
               <Button type='button' variant='outline' onClick={onClose}>
                  Cancel
               </Button>
               <Button type='submit' disabled={pending}>
                  {pending ? 'Saving…' : team ? 'Save changes' : 'Create team'}
               </Button>
            </div>
         </form>
      </Dialog>
   )
}

export default TeamFormDialog
