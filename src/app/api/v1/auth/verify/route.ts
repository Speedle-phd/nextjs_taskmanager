import { and, eq } from 'drizzle-orm'
import { redirect } from 'next/navigation'
import { readVerifyEmailToken } from '../../../../../../lib/authTokens'
import { db } from '@/drizzle/db'
import { UserTable } from '@/drizzle/schema'

// Opened from the verification email: GET /api/v1/auth/verify?token=...
export async function GET(request: Request) {
   const token = new URL(request.url).searchParams.get('token')
   const claims = token ? await readVerifyEmailToken(token) : null

   // Only verifies the address the link was sent to (an email change in between makes old links useless).
   const updated = claims
      ? await db
           .update(UserTable)
           .set({ verified: true })
           .where(and(eq(UserTable.id, claims.userId), eq(UserTable.email, claims.email), eq(UserTable.deprecated, false)))
           .returning({ id: UserTable.id })
      : []

   redirect(updated.length > 0 ? '/' : '/?verification=failed')
}
