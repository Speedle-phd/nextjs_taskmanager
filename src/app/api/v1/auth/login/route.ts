import bcrypt from 'bcrypt'
import { startSession } from '../../../../../../lib/session'
import { clientIp, rateLimit, tooManyRequests } from '../../../../../../lib/rateLimit'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { badRequest, emailMatches, parseBody } from '@/features/auth'
import { loginSchema } from '@/zod/auth'

// Compared against when the account doesn't exist, so both cases take about as long.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10)
const FIFTEEN_MINUTES = 15 * 60 * 1000

export async function POST(request: Request) {
   try {
      const parsed = await parseBody(request, loginSchema)
      if (!parsed.success) return badRequest('Email and password are required')
      const email = parsed.data.email.toLowerCase()

      if (!rateLimit(`login:ip:${clientIp(request)}`, 30, FIFTEEN_MINUTES) ||
         !rateLimit(`login:account:${email}`, 10, FIFTEEN_MINUTES)) {
         return tooManyRequests()
      }

      const [user] = await db
         .select({ id: UserTable.id, password: UserTable.password, deprecated: UserTable.deprecated })
         .from(UserTable)
         .where(emailMatches(email))

      const passwordOk = await bcrypt.compare(parsed.data.password, user?.password ?? DUMMY_HASH)
      // Same answer for unknown email, deleted account and wrong password (no account enumeration).
      if (!user || !user.password || user.deprecated || !passwordOk) {
         return Response.json({ error: 'Invalid email or password' }, { status: 401 })
      }

      await startSession(user.id)
      return Response.json({ message: 'Logged in successfully' }, { status: 200 })
   } catch (error) {
      console.error('Error during login:', error)
      return Response.json({ error: 'Internal Server Error' }, { status: 500 })
   }
}
