import bcrypt from 'bcrypt'
import { eq } from 'drizzle-orm'
import { cookies } from 'next/headers'
import { OIDC_FLOW_COOKIE, oidcFlowCookieOptions } from '../../../../../../../lib/oidcFlow'
import { rateLimit, tooManyRequests } from '../../../../../../../lib/rateLimit'
import { getSessionUserId } from '../../../../../../../lib/session'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'
import { badRequest, notFound, parseBody, unauthorized } from '@/features/auth'
import { logOidcError } from '@/features/oidc/client'
import { CONNECT_ERRORS } from '@/features/oidc/messages'
import { oidcClient } from '@/features/oidc/server'
import { connectPocketIdSchema } from '@/zod/auth'

// POST { currentPassword }: returns the Pocket ID address to open. The password is required, so a
// stolen session alone can't attach someone else's Pocket ID login to the account.
export async function POST(req: Request) {
   if (!oidcClient) return notFound()
   const userId = await getSessionUserId()
   if (!userId) return unauthorized()

   const parsed = await parseBody(req, connectPocketIdSchema)
   if (!parsed.success) return badRequest(parsed.error)
   if (!rateLimit(`connect-pocket-id:${userId}`, 10, 15 * 60 * 1000)) return tooManyRequests()

   try {
      const [user] = await db
         .select({
            password: UserTable.password,
            deprecated: UserTable.deprecated,
            oidcSubject: UserTable.oidcSubject,
         })
         .from(UserTable)
         .where(eq(UserTable.id, userId))
      if (!user || user.deprecated) return unauthorized()
      if (user.oidcSubject) return Response.json({ error: CONNECT_ERRORS.already_connected }, { status: 409 })
      if (!user.password || !(await bcrypt.compare(parsed.data.currentPassword, user.password))) {
         return badRequest('Your current password is not correct.')
      }
   } catch (error) {
      console.error('Error connecting Pocket ID:', error)
      return Response.json({ error: 'Failed to connect Pocket ID.' }, { status: 500 })
   }

   try {
      const { url, flowToken } = await oidcClient.start({ mode: 'connect', userId })
      const cookieStore = await cookies()
      cookieStore.set(OIDC_FLOW_COOKIE, flowToken, oidcFlowCookieOptions())
      return Response.json({ url })
   } catch (error) {
      logOidcError('connect start', error)
      return Response.json({ error: 'Pocket ID can’t be reached right now. Please try again later.' }, { status: 502 })
   }
}
