'use client'

import { ArrowLeft, ClipboardCheck, Crown, LogOut, Pencil, Trash2, UserMinus, UserPlus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'react-toastify'
import ConfirmDialog from '@/components/app/ConfirmDialog'
import PageHeader from '@/components/app/PageHeader'
import { Button } from '@/components/ui/button'
import type { PublicUser } from '@/features/auth'
import AddMemberDialog from './AddMemberDialog'
import TeamFormDialog from './TeamFormDialog'

type Props = {
   team: { id: string; name: string; description: string | null; teamLeader: string }
   members: PublicUser[]
   userId: string
}

type Open = { kind: 'edit' } | { kind: 'add' } | { kind: 'leave' } | { kind: 'delete' } | { kind: 'remove'; member: PublicUser } | null

const displayName = (m: PublicUser) => [m.fname, m.lname].filter(Boolean).join(' ') || m.email
const initials = (m: PublicUser) =>
   ((m.fname?.[0] ?? '') + (m.lname?.[0] ?? '') || m.email[0] || '?').toUpperCase()

const TeamDetail = ({ team, members, userId }: Props) => {
   const router = useRouter()
   const [open, setOpen] = useState<Open>(null)
   const [pending, setPending] = useState(false)
   const isLeader = team.teamLeader === userId
   const close = () => setOpen(null)
   const sorted = [...members].sort((a, b) =>
      a.id === team.teamLeader ? -1 : b.id === team.teamLeader ? 1 : displayName(a).localeCompare(displayName(b))
   )

   const call = async (url: string, method: string, body: unknown, success: string, then: () => void) => {
      setPending(true)
      try {
         const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Something went wrong.')
         toast.success(success)
         close()
         then()
      } catch (err) {
         toast.error(err instanceof Error ? err.message : 'Something went wrong.')
      } finally {
         setPending(false)
      }
   }

   return (
      <>
         <PageHeader
            eyebrow={
               <Link href='/teams' className='inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground'>
                  <ArrowLeft aria-hidden className='size-4' /> Teams
               </Link>
            }
            title={team.name}
            description={team.description || undefined}
            actions={
               <>
                  {isLeader ? (
                     <Button variant='outline' onClick={() => setOpen({ kind: 'edit' })}>
                        <Pencil aria-hidden /> Edit
                     </Button>
                  ) : null}
                  <Button asChild>
                     <Link href={`/tasks/team-tasks/${team.id}`}>
                        <ClipboardCheck aria-hidden /> Team tasks
                     </Link>
                  </Button>
               </>
            }
         />

         <div className='grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'>
            <section aria-labelledby='members' className='rounded-xl border bg-card'>
               <div className='flex flex-wrap items-center justify-between gap-3 border-b p-4'>
                  <h2 id='members' className='font-semibold'>
                     Members <span className='font-normal text-muted-foreground'>({members.length})</span>
                  </h2>
                  {isLeader ? (
                     <Button size='sm' variant='outline' onClick={() => setOpen({ kind: 'add' })}>
                        <UserPlus aria-hidden /> Add member
                     </Button>
                  ) : null}
               </div>
               <ul className='divide-y' role='list'>
                  {sorted.map((m) => (
                     <li key={m.id} className='flex items-center gap-3 px-4 py-3'>
                        <span aria-hidden className='grid size-9 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground'>
                           {initials(m)}
                        </span>
                        <span className='min-w-0 flex-1'>
                           <span className='flex flex-wrap items-center gap-x-2 font-medium break-words'>
                              {displayName(m)}
                              {m.id === userId ? <span className='text-xs font-normal text-muted-foreground'>(you)</span> : null}
                           </span>
                           <span className='block text-sm break-all text-muted-foreground'>{m.email}</span>
                        </span>
                        {m.id === team.teamLeader ? (
                           <span className='inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground'>
                              <Crown aria-hidden className='size-3.5' /> Leader
                           </span>
                        ) : isLeader ? (
                           <Button variant='ghost' size='icon' onClick={() => setOpen({ kind: 'remove', member: m })}>
                              <UserMinus aria-hidden />
                              <span className='sr-only'>Remove {displayName(m)}</span>
                           </Button>
                        ) : null}
                     </li>
                  ))}
               </ul>
            </section>

            <section aria-labelledby='danger' className='h-fit rounded-xl border bg-card p-4'>
               <h2 id='danger' className='font-semibold'>
                  {isLeader ? 'Delete team' : 'Leave team'}
               </h2>
               <p className='mt-1 text-sm text-muted-foreground'>
                  {isLeader
                     ? 'Deletes the team and all its tasks for every member.'
                     : 'You lose access to the team and its tasks. The leader can add you again.'}
               </p>
               <Button
                  variant='outline'
                  className='mt-4 border-destructive/50 text-destructive hover:bg-destructive-soft hover:text-destructive-soft-foreground'
                  onClick={() => setOpen({ kind: isLeader ? 'delete' : 'leave' })}
               >
                  {isLeader ? <Trash2 aria-hidden /> : <LogOut aria-hidden />}
                  {isLeader ? 'Delete team' : 'Leave team'}
               </Button>
            </section>
         </div>

         {open?.kind === 'edit' ? <TeamFormDialog team={team} onClose={close} /> : null}
         {open?.kind === 'add' ? <AddMemberDialog teamId={team.id} memberIds={members.map((m) => m.id)} onClose={close} /> : null}
         {open?.kind === 'remove' ? (
            <ConfirmDialog
               title={`Remove ${displayName(open.member)}?`}
               description='They lose access to the team and its tasks.'
               confirmLabel='Remove'
               pending={pending}
               onClose={close}
               onConfirm={() =>
                  call('/api/v1/team/manage-user', 'DELETE', { teamId: team.id, userId: open.member.id }, 'Member removed', () =>
                     router.refresh()
                  )
               }
            />
         ) : null}
         {open?.kind === 'leave' ? (
            <ConfirmDialog
               title={`Leave ${team.name}?`}
               description='You lose access to the team and its tasks.'
               confirmLabel='Leave team'
               pending={pending}
               onClose={close}
               onConfirm={() =>
                  call('/api/v1/team/manage-user', 'DELETE', { teamId: team.id, userId }, 'You left the team', () => {
                     router.push('/teams')
                     router.refresh()
                  })
               }
            />
         ) : null}
         {open?.kind === 'delete' ? (
            <ConfirmDialog
               title={`Delete ${team.name}?`}
               description='The team and all its tasks are deleted for every member. This cannot be undone.'
               confirmLabel='Delete team'
               pending={pending}
               onClose={close}
               onConfirm={() =>
                  call('/api/v1/team', 'DELETE', { teamId: team.id }, 'Team deleted', () => {
                     router.push('/teams')
                     router.refresh()
                  })
               }
            />
         ) : null}
      </>
   )
}

export default TeamDetail
