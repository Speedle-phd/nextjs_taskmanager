export type OidcSettings = { issuer: URL; clientId: string; clientSecret: string }

const NAMES = ['OIDC_ISSUER', 'OIDC_CLIENT_ID', 'OIDC_CLIENT_SECRET'] as const
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/** Plain http is only acceptable for a provider on this machine (tests, local development). */
export const isLoopbackHttp = (url: URL) => url.protocol === 'http:' && LOOPBACK_HOSTS.has(url.hostname)

const parseIssuer = (value: string) => {
   const url = URL.canParse(value) ? new URL(value) : null
   return url && (url.protocol === 'https:' || isLoopbackHttp(url)) ? url : null
}

/** Settings for login with Pocket ID; null turns it off. The warning names settings, never their values. */
export const readOidcSettings = (
   source: Partial<Record<(typeof NAMES)[number], string>>
): { settings: OidcSettings | null; warning: string | null } => {
   const missing = NAMES.filter((name) => !source[name])
   if (missing.length === NAMES.length) return { settings: null, warning: null }
   if (missing.length > 0) {
      return { settings: null, warning: `Login with Pocket ID is off. Missing settings: ${missing.join(', ')}` }
   }
   const issuer = parseIssuer(source.OIDC_ISSUER!)
   if (!issuer) return { settings: null, warning: 'Login with Pocket ID is off. OIDC_ISSUER must be an https address.' }
   return {
      settings: { issuer, clientId: source.OIDC_CLIENT_ID!, clientSecret: source.OIDC_CLIENT_SECRET! },
      warning: null,
   }
}
