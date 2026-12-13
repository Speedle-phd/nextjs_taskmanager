import bcrypt from 'bcrypt'
import { eq } from 'drizzle-orm'
import { getSessionUserId } from '../../../../../../lib/session'
import { rateLimit, tooManyRequests } from '../../../../../../lib/rateLimit'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { badRequest, parseBody, unauthorized } from '@/features/auth'
import { changePasswordSchema } from '@/zod/auth'

// PATCH { currentPassword, password }: the current password is required, so a stolen session alone can't change it.
export async function PATCH(req: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()

   const parsed = await parseBody(req, changePasswordSchema)
   if (!parsed.success) return badRequest(parsed.error)
   if (!rateLimit(`change-password:${userId}`, 10, 15 * 60 * 1000)) return tooManyRequests()

   try {
      const [user] = await db
         .select({ password: UserTable.password })
         .from(UserTable)
         .where(eq(UserTable.id, userId))
      if (!user?.password || !(await bcrypt.compare(parsed.data.currentPassword, user.password))) {
         return Response.json({ error: 'Your current password is not correct.' }, { status: 400 })
      }

      const hashedPassword = await bcrypt.hash(parsed.data.password, 10)
      await db.update(UserTable).set({ password: hashedPassword }).where(eq(UserTable.id, userId))
      return Response.json({ message: 'Password changed successfully.' })
   } catch (error) {
      console.error('Error changing password:', error)
      return Response.json({ error: 'Failed to change password.' }, { status: 500 })
   }
}
