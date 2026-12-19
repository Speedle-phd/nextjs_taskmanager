import { cookies } from 'next/headers'
import { OIDC_FLOW_COOKIE, oidcFlowCookieOptions } from '../../../../../../../lib/oidcFlow'
import { notFound } from '@/features/auth'
import { loginErrorPath } from '@/features/oidc/callback'
import { logOidcError } from '@/features/oidc/client'
import { appUrl, oidcClient, redirectTo } from '@/features/oidc/server'

export const dynamic = 'force-dynamic'

// Opened by the "Log in with Pocket ID" button: sends the browser to Pocket ID.
export async function GET() {
   if (!oidcClient) return notFound()
   try {
      const { url, flowToken } = await oidcClient.start({ mode: 'login' })
      const cookieStore = await cookies()
      cookieStore.set(OIDC_FLOW_COOKIE, flowToken, oidcFlowCookieOptions())
      return redirectTo(url)
   } catch (error) {
      logOidcError('login start', error)
      return redirectTo(appUrl(loginErrorPath('failed')))
   }
}
