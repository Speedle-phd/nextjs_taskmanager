import { cookies } from 'next/headers'
import { OIDC_FLOW_COOKIE, oidcFlowCookieOptions } from '../../../../../../../lib/oidcFlow'
import { endSession, getSessionUserId, startSession } from '../../../../../../../lib/session'
import { notFound } from '@/features/auth'
import { accountStore } from '@/features/oidc/accounts'
import { runCallback } from '@/features/oidc/callback'
import { appUrl, oidcClient, redirectTo } from '@/features/oidc/server'

export const dynamic = 'force-dynamic'

// Pocket ID sends the browser back here, for logins and for connecting an account.
export async function GET(request: Request) {
   if (!oidcClient) return notFound()

   const cookieStore = await cookies()
   const flowToken = cookieStore.get(OIDC_FLOW_COOKIE)?.value
   // Each started login works once.
   cookieStore.delete({ name: OIDC_FLOW_COOKIE, path: oidcFlowCookieOptions().path })

   const result = await runCallback(
      { client: oidcClient, accounts: accountStore },
      { flowToken, search: new URL(request.url).search, sessionUserId: await getSessionUserId() }
   )
   if (result.endSession) await endSession()
   if (result.startSessionFor) await startSession(result.startSessionFor)
   return redirectTo(appUrl(result.path))
}
