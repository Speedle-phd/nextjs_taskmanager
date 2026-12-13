import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { getSessionUserId } from '../../../../../lib/session'
import { db } from '@/drizzle/db'
import { StickyNotesTable } from '@/drizzle/schema'
import { badRequest, notFound, parseBody, unauthorized } from '@/features/auth'

const createSchema = z.object({
   title: z.string().trim().min(1, 'Title is required').max(200),
   priority: z
      .string()
      .transform((v) => v.toUpperCase())
      .pipe(z.enum(['LOW', 'MEDIUM', 'HIGH'], { message: 'Priority must be LOW, MEDIUM, or HIGH' })),
   dueDate: z
      .union([z.string(), z.null()])
      .optional()
      .refine((v) => !v || !Number.isNaN(new Date(v).getTime()), 'Invalid due date format'),
})

export async function POST(req: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(req, createSchema)
   if (!parsed.success) return badRequest(parsed.error)

   try {
      const { title, priority, dueDate } = parsed.data
      await db.insert(StickyNotesTable).values({ title, priority, dueDate: dueDate ? new Date(dueDate) : null, userId })
      return Response.json({ message: 'Sticky Note added successfully' }, { status: 201 })
   } catch (error) {
      console.error('Error adding sticky note:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}

export async function DELETE(req: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(req, z.object({ id: z.string().uuid('Invalid id') }))
   if (!parsed.success) return badRequest(parsed.error)

   try {
      // Only the owner's note (this used to delete anyone's note by id).
      const deleted = await db
         .delete(StickyNotesTable)
         .where(and(eq(StickyNotesTable.id, parsed.data.id), eq(StickyNotesTable.userId, userId)))
         .returning({ id: StickyNotesTable.id })
      if (deleted.length === 0) return notFound('Sticky note not found')
      return Response.json({ message: 'Sticky note deleted successfully' })
   } catch (error) {
      console.error('Error deleting sticky note:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}
