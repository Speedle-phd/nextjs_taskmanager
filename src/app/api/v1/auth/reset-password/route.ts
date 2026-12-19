import bcrypt from 'bcrypt'
import { and, eq, isNotNull } from 'drizzle-orm'
import { sendPasswordResetEmail } from '../../../../../../lib/email'
import {
   passwordFingerprint,
   readResetPasswordToken,
   signResetPasswordToken,
} from '../../../../../../lib/authTokens'
import { clientIp, rateLimit, tooManyRequests } from '../../../../../../lib/rateLimit'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { badRequest, emailMatches, parseBody } from '@/features/auth'
import { resetPasswordSchema, resetRequestSchema } from '@/zod/auth'

const HOUR = 60 * 60 * 1000

// POST { email }: emails a reset link. Same answer whether or not the account exists.
// Accounts without a password log in with Pocket ID: a reset would get around its group check.
export async function POST(req: Request) {
   const parsed = await parseBody(req, resetRequestSchema)
   if (!parsed.success) return badRequest('Please enter a valid email address')
   const email = parsed.data.email.toLowerCase()
   if (!rateLimit(`reset:ip:${clientIp(req)}`, 10, HOUR) || !rateLimit(`reset:account:${email}`, 3, HOUR)) {
      return tooManyRequests()
   }

   try {
      const [user] = await db
         .select({ id: UserTable.id, email: UserTable.email, password: UserTable.password })
         .from(UserTable)
         .where(and(emailMatches(email), eq(UserTable.deprecated, false), isNotNull(UserTable.password)))
      if (user) {
         await sendPasswordResetEmail(user.email, await signResetPasswordToken(user.id, user.password))
      }
   } catch (error) {
      // Logged only: a different answer here would reveal that the account exists.
      console.error('Error sending password reset email:', error)
   }
   return Response.json({ message: 'If an account exists for this email, we sent a link to reset the password.' })
}

// PATCH { token, password }: sets the new password from the emailed link.
export async function PATCH(req: Request) {
   const parsed = await parseBody(req, resetPasswordSchema)
   if (!parsed.success) return badRequest(parsed.error)
   if (!rateLimit(`reset-confirm:ip:${clientIp(req)}`, 20, HOUR)) return tooManyRequests()

   const invalidLink = () =>
      Response.json({ error: 'This reset link is invalid or has expired. Please request a new one.' }, { status: 400 })

   try {
      const claims = await readResetPasswordToken(parsed.data.token)
      if (!claims) return invalidLink()
      const [user] = await db
         .select({ id: UserTable.id, password: UserTable.password, deprecated: UserTable.deprecated })
         .from(UserTable)
         .where(eq(UserTable.id, claims.userId))
      // The fingerprint changes with the password, so a used link can't be replayed.
      if (!user?.password || user.deprecated || passwordFingerprint(user.password) !== claims.fingerprint) {
         return invalidLink()
      }

      const hashedPassword = await bcrypt.hash(parsed.data.password, 10)
      await db.update(UserTable).set({ password: hashedPassword }).where(eq(UserTable.id, user.id))
      return Response.json({ message: 'Your password was changed. You can log in now.' })
   } catch (error) {
      console.error('Error resetting password:', error)
      return Response.json({ error: 'Failed to reset the password.' }, { status: 500 })
   }
}
