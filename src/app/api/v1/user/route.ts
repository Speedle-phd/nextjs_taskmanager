import { and, eq, ne } from 'drizzle-orm'
import { z } from 'zod'
import { getSessionUserId } from '../../../../../lib/session'
import { sendVerificationEmail } from '../../../../../lib/email'
import { signVerifyEmailToken } from '../../../../../lib/authTokens'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { badRequest, emailMatches, notFound, parseBody, unauthorized } from '@/features/auth'

// The logged-in user's own profile: everything the settings screens need, never the password hash.
const ownProfileColumns = {
   id: UserTable.id,
   email: UserTable.email,
   fname: UserTable.fname,
   lname: UserTable.lname,
   role: UserTable.role,
   verified: UserTable.verified,
   visible: UserTable.visible,
}

export async function GET() {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   try {
      const [user] = await db.select(ownProfileColumns).from(UserTable).where(eq(UserTable.id, userId))
      if (!user) return notFound('User not found')
      return Response.json(user)
   } catch (error) {
      console.error('Error fetching user info:', error)
      return Response.json({ error: 'Failed to fetch user info' }, { status: 500 })
   }
}

// Only these fields can be changed here (the old handler wrote any field, e.g. `verified` or `role`).
// An empty string means "leave unchanged", matching the settings form.
const optionalText = (label: string) =>
   z.string().trim().max(100).refine((v) => v === '' || v.length >= 2, `${label} must be at least 2 characters long`).optional()
const profileSchema = z
   .object({
      fname: optionalText('First name'),
      lname: optionalText('Last name'),
      email: z.union([z.string().trim().email('Invalid email address').max(254), z.literal('')]).optional(),
   })
   .strict()

export async function PATCH(req: Request) {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   const parsed = await parseBody(req, profileSchema)
   if (!parsed.success) return badRequest(parsed.error)

   const { fname, lname } = parsed.data
   const email = parsed.data.email?.toLowerCase()
   const changes: Partial<typeof UserTable.$inferInsert> = {}
   if (fname) changes.fname = fname
   if (lname) changes.lname = lname

   try {
      const [current] = await db.select({ email: UserTable.email }).from(UserTable).where(eq(UserTable.id, userId))
      if (!current) return notFound('User not found')

      const emailChanged = !!email && email !== current.email.toLowerCase()
      if (emailChanged) {
         const taken = await db
            .select({ id: UserTable.id })
            .from(UserTable)
            .where(and(emailMatches(email), ne(UserTable.id, userId)))
         if (taken.length > 0) return Response.json({ error: 'This email address is already in use.' }, { status: 409 })
         // A new address has to be confirmed again.
         changes.email = email
         changes.verified = false
      }
      if (Object.keys(changes).length === 0) return badRequest('Please fill at least one field.')

      await db.update(UserTable).set(changes).where(eq(UserTable.id, userId))

      if (emailChanged) {
         try {
            await sendVerificationEmail(email, await signVerifyEmailToken(userId, email))
         } catch (error) {
            console.error('Profile: verification email failed:', error)
         }
      }
      return Response.json({ message: 'User info updated successfully.', emailChanged })
   } catch (error) {
      console.error('Error updating user info:', error)
      return Response.json({ error: 'Failed to update user info' }, { status: 500 })
   }
}
