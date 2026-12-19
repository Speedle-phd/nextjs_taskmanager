import { errorMessage, LOGIN_ERRORS } from '@/features/oidc/messages'
import { oidcClient } from '@/features/oidc/server'
import LoginForm from './LoginForm'

// Never prerendered: the Docker build runs without the Pocket ID settings.
export const dynamic = 'force-dynamic'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
   const { error } = await searchParams
   const ssoEnabled = oidcClient !== null
   return <LoginForm ssoEnabled={ssoEnabled} ssoError={ssoEnabled ? errorMessage(LOGIN_ERRORS, error) : null} />
}
