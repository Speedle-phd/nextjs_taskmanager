import { env } from '@/drizzle/env'
import { createOidcClient } from './client'
import { readOidcSettings } from './settings'

const { settings, warning } = readOidcSettings(env)
if (warning) console.warn(warning)

/** Absolute address inside this app. From BASE_URL: behind nginx the request address is the internal one. */
export const appUrl = (path: string) => new URL(path, env.BASE_URL).href

/** Null when login with Pocket ID is not set up. Use it in dynamic pages and routes only: the build has no settings. */
export const oidcClient = settings ? createOidcClient(settings, appUrl('/api/v1/auth/oidc/callback')) : null

export const redirectTo = (url: string) =>
   new Response(null, { status: 302, headers: { Location: url, 'Cache-Control': 'no-store' } })
