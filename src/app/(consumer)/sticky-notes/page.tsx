import type { Metadata } from 'next'
import { StickyNote } from 'lucide-react'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import EmptyState from '@/components/app/EmptyState'
import PageHeader from '@/components/app/PageHeader'
import { AddNoteButton, DeleteNoteButton } from '@/components/notes/NoteActions'
import { NOTE_CLASS } from '@/components/notes/noteStyles'
import { DueChip } from '@/components/tasks/TaskBadges'
import { db } from '@/drizzle/db'
import { StickyNotesTable } from '@/drizzle/schema'
import { PRIORITY_LABEL } from '@/features/tasks/model'
import { cn } from '@/lib/utils'
import { getSessionUserId } from '../../../../lib/session'

export const metadata: Metadata = { title: 'Notes' }

const StickyNotePage = async () => {
   const userId = await getSessionUserId()
   if (!userId) redirect('/login')
   const notes = await db
      .select({
         id: StickyNotesTable.id,
         title: StickyNotesTable.title,
         priority: StickyNotesTable.priority,
         dueDate: StickyNotesTable.dueDate,
      })
      .from(StickyNotesTable)
      .where(eq(StickyNotesTable.userId, userId))

   return (
      <>
         <PageHeader title='Sticky notes' description='Quick reminders, no paper needed.' actions={<AddNoteButton />} />
         {notes.length === 0 ? (
            <EmptyState icon={StickyNote} title='Your board is empty' action={<AddNoteButton label='Write a note' />}>
               Jot down anything you want to keep in view.
            </EmptyState>
         ) : (
            <ul className='grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-4' role='list'>
               {notes.map((note, i) => {
                  const priority = note.priority ?? 'MEDIUM'
                  return (
                     <li
                        key={note.id}
                        className={cn(
                           'flex min-h-44 flex-col gap-3 rounded-sm p-4 text-note-foreground shadow-md',
                           NOTE_CLASS[priority],
                           i % 3 === 0 ? 'motion-safe:-rotate-1' : i % 3 === 1 ? 'motion-safe:rotate-1' : ''
                        )}
                     >
                        <div className='flex items-start gap-2'>
                           <p className='flex-1 font-hand text-2xl leading-tight font-bold break-words'>{note.title}</p>
                           <DeleteNoteButton id={note.id} title={note.title} />
                        </div>
                        <div className='mt-auto flex flex-wrap items-center gap-2 text-xs font-medium'>
                           <span className='rounded-full bg-white/60 px-2 py-0.5'>{PRIORITY_LABEL[priority]} priority</span>
                           <DueChip dueDate={note.dueDate} done={false} />
                        </div>
                     </li>
                  )
               })}
            </ul>
         )}
      </>
   )
}

export default StickyNotePage
