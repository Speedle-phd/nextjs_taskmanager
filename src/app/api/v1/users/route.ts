import { and, asc, eq, ilike, sql } from 'drizzle-orm'
import { z } from 'zod'
import { getSessionUserId } from '../../../../../lib/session'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { parseBody, publicUserColumns, unauthorized } from '@/features/auth'

const searchSchema = z.object({ searchTerm: z.string().trim().max(100).optional() })

// POST { searchTerm }: up to 5 visible users whose full name matches. Public fields only.
export async function POST(req: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()

   const parsed = await parseBody(req, searchSchema)
   const searchTerm = parsed.success ? parsed.data.searchTerm ?? '' : ''
   if (searchTerm.length < 2) return Response.json({ users: [] })

   try {
      // Escape LIKE wildcards so "%" or "_" in the input match literally.
      const pattern = `%${searchTerm.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
      const users = await db
         .select(publicUserColumns)
         .from(UserTable)
         .where(
            and(
               eq(UserTable.visible, true),
               eq(UserTable.deprecated, false),
               ilike(sql`concat(${UserTable.fname}, ' ', ${UserTable.lname})`, pattern)
            )
         )
         .orderBy(asc(UserTable.email))
         .limit(5)
      return Response.json({ users })
   } catch (error) {
      console.error('Error searching users:', error)
      return Response.json({ error: 'Failed to fetch users' }, { status: 500 })
   }
}
