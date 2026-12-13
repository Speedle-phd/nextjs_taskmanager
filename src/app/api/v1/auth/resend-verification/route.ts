import { eq } from 'drizzle-orm'
import { getSessionUserId } from '../../../../../../lib/session'
import { sendVerificationEmail } from '../../../../../../lib/email'
import { signVerifyEmailToken } from '../../../../../../lib/authTokens'
import { rateLimit, tooManyRequests } from '../../../../../../lib/rateLimit'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { unauthorized } from '@/features/auth'

// Replaces the old open /auth/send-email relay: the server builds the email, only for the logged-in user.
export async function POST() {
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()
   if (!rateLimit(`resend-verification:${userId}`, 3, 15 * 60 * 1000)) return tooManyRequests()

   try {
      const [user] = await db
         .select({ email: UserTable.email, verified: UserTable.verified })
         .from(UserTable)
         .where(eq(UserTable.id, userId))
      if (!user) return unauthorized()
      if (user.verified) return Response.json({ message: 'Your account is already verified.' })

      await sendVerificationEmail(user.email, await signVerifyEmailToken(userId, user.email))
      return Response.json({ message: 'Verification email sent.' })
   } catch (error) {
      console.error('Error resending verification email:', error)
      return Response.json({ error: 'Could not send the email. Please try again later.' }, { status: 502 })
   }
}
