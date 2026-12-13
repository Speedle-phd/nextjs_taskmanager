'use client'

import { UserPlus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useState } from 'react'
import { toast } from 'react-toastify'
import Dialog from '@/components/app/Dialog'
import { hintClass, labelClass } from '@/components/app/fieldStyles'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { PublicUser } from '@/features/auth'

const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)

type Props = { teamId: string; memberIds: string[]; onClose: () => void }

/** Search people who chose to be findable, or add anyone by their exact email. */
const AddMemberDialog = ({ teamId, memberIds, onClose }: Props) => {
   const router = useRouter()
   const inputId = useId()
   const [query, setQuery] = useState('')
   // Results belong to the term they were fetched for, so stale ones never show.
   const [found, setFound] = useState<{ term: string; users: PublicUser[] } | null>(null)
   const [adding, setAdding] = useState<string | null>(null)
   const term = query.trim()
   const results = term.length >= 2 && found?.term === term ? found.users : null

   useEffect(() => {
      if (term.length < 2) return
      const controller = new AbortController()
      const timer = setTimeout(() => {
         fetch('/api/v1/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ searchTerm: term }),
            signal: controller.signal,
         })
            .then((res) => (res.ok ? res.json() : { users: [] }))
            .then((data: { users: PublicUser[] }) =>
               setFound({ term, users: data.users.filter((u) => !memberIds.includes(u.id)) })
            )
            .catch(() => undefined)
      }, 300)
      return () => {
         clearTimeout(timer)
         controller.abort()
      }
   }, [term, memberIds])

   const add = async (email: string) => {
      setAdding(email)
      try {
         const res = await fetch('/api/v1/team/manage-user', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, teamId }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Could not add this person.')
         toast.success(`${email} was added`)
         router.refresh()
         onClose()
      } catch (err) {
         toast.error(err instanceof Error ? err.message : 'Could not add this person.')
      } finally {
         setAdding(null)
      }
   }

   const exactMatch = results?.some((u) => u.email.toLowerCase() === term.toLowerCase())

   return (
      <Dialog title='Add a member' onClose={onClose}>
         <div className='grid gap-1.5'>
            <label htmlFor={inputId} className={labelClass}>
               Name or email
            </label>
            <Input
               id={inputId}
               data-autofocus
               type='search'
               value={query}
               onChange={(e) => setQuery(e.target.value)}
               autoComplete='off'
               aria-describedby={`${inputId}-hint`}
            />
            <p id={`${inputId}-hint`} className={hintClass}>
               Only people who made their profile findable show up. Anyone else can be added by their exact email.
            </p>
         </div>

         <div aria-live='polite' className='sr-only'>
            {results ? `${results.length} ${results.length === 1 ? 'person' : 'people'} found` : ''}
         </div>

         {results && results.length > 0 ? (
            <ul className='-mx-2 grid max-h-72 gap-1 overflow-y-auto' role='list'>
               {results.map((u) => {
                  const name = [u.fname, u.lname].filter(Boolean).join(' ')
                  return (
                     <li key={u.id} className='flex items-center gap-3 rounded-md px-2 py-2 hover:bg-accent'>
                        <span className='min-w-0 flex-1'>
                           {name ? <span className='block font-medium break-words'>{name}</span> : null}
                           <span className='block text-sm break-all text-muted-foreground'>{u.email}</span>
                        </span>
                        <Button size='sm' variant='outline' disabled={adding !== null} onClick={() => add(u.email)}>
                           <UserPlus aria-hidden /> Add<span className='sr-only'> {name || u.email}</span>
                        </Button>
                     </li>
                  )
               })}
            </ul>
         ) : results && !looksLikeEmail(term) ? (
            <p className='text-sm text-muted-foreground'>Nobody found. Try their full email address.</p>
         ) : null}

         {looksLikeEmail(term) && !exactMatch ? (
            <Button variant='secondary' className='justify-start' disabled={adding !== null} onClick={() => add(term)}>
               <UserPlus aria-hidden />
               <span className='truncate'>Add {term}</span>
            </Button>
         ) : null}
      </Dialog>
   )
}

export default AddMemberDialog
