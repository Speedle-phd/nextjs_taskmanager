import bcrypt from 'bcrypt'
import { eq } from 'drizzle-orm'
import { startSession } from '../../../../../../lib/session'
import { sendVerificationEmail } from '../../../../../../lib/email'
import { signVerifyEmailToken } from '../../../../../../lib/authTokens'
import { clientIp, rateLimit, tooManyRequests } from '../../../../../../lib/rateLimit'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { badRequest, emailMatches, parseBody } from '@/features/auth'
import { signupSchema } from '@/zod/auth'

export async function POST(request: Request) {
   try {
      if (!rateLimit(`signup:ip:${clientIp(request)}`, 10, 60 * 60 * 1000)) return tooManyRequests()

      const parsed = await parseBody(request, signupSchema)
      if (!parsed.success) return badRequest(parsed.error)
      const email = parsed.data.email.toLowerCase()
      const hashedPassword = await bcrypt.hash(parsed.data.password, 10)

      const [existing] = await db
         .select({ id: UserTable.id, deprecated: UserTable.deprecated })
         .from(UserTable)
         .where(emailMatches(email))

      // An active account is never touched here (this used to overwrite its password).
      // App choice: say so plainly, since the form logs the new user in right away.
      if (existing && !existing.deprecated) {
         return Response.json({ error: 'An account with this email already exists. Please log in.' }, { status: 409 })
      }

      // A deleted account may sign up again: it starts over unverified and without its old Pocket ID connection.
      const [user] = existing
         ? await db
              .update(UserTable)
              .set({
                 password: hashedPassword,
                 deprecated: false,
                 deprecatedAt: null,
                 verified: false,
                 oidcSubject: null,
              })
              .where(eq(UserTable.id, existing.id))
              .returning({ id: UserTable.id, email: UserTable.email })
         : await db
              .insert(UserTable)
              .values({ email, password: hashedPassword, deprecated: false })
              .returning({ id: UserTable.id, email: UserTable.email })

      await startSession(user.id)

      // The account exists either way; a failed email can be resent from the "not verified" page.
      let emailSent = true
      try {
         await sendVerificationEmail(user.email, await signVerifyEmailToken(user.id, user.email))
      } catch (error) {
         emailSent = false
         console.error('Signup: verification email failed:', error)
      }

      return Response.json({ message: 'User signed up successfully', emailSent }, { status: 201 })
   } catch (error) {
      console.error('Error during signup:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}
