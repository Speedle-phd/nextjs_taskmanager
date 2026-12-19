import * as oidc from 'openid-client'
import { signOidcFlow, type OidcFlow, type OidcFlowMode } from '../../../lib/oidcFlow'
import type { Claims } from './rules'
import { isLoopbackHttp, type OidcSettings } from './settings'

const SCOPES = 'openid profile email groups'
const TIMEOUT_SECONDS = 8

/** Authorization code flow with PKCE, state and nonce. `callbackUrl` comes from BASE_URL, never from the request. */
export const createOidcClient = (settings: OidcSettings, callbackUrl: string) => {
   let discovered: Promise<oidc.Configuration> | null = null

   const discover = async () => {
      const config = await oidc.discovery(settings.issuer, settings.clientId, settings.clientSecret, undefined, {
         timeout: TIMEOUT_SECONDS, // also used for the later requests
         execute: isLoopbackHttp(settings.issuer) ? [oidc.allowInsecureRequests] : [],
      })
      // Check the ID token's signature too, not only that it came over TLS.
      oidc.enableNonRepudiationChecks(config)
      return config
   }

   // Fetched when first needed; a failure is not kept, so the next login tries again.
   const getConfig = () => {
      discovered ??= discover().catch((error) => {
         discovered = null
         throw error
      })
      return discovered
   }

   return {
      /** Address to send the browser to, and the signed cookie value the callback needs. */
      start: async (mode: OidcFlowMode) => {
         const config = await getConfig()
         const flow: OidcFlow = {
            ...mode,
            verifier: oidc.randomPKCECodeVerifier(),
            state: oidc.randomState(),
            nonce: oidc.randomNonce(),
         }
         const url = oidc.buildAuthorizationUrl(config, {
            redirect_uri: callbackUrl,
            scope: SCOPES,
            code_challenge: await oidc.calculatePKCECodeChallenge(flow.verifier),
            code_challenge_method: 'S256',
            state: flow.state,
            nonce: flow.nonce,
         })
         return { url: url.href, flowToken: await signOidcFlow(flow) }
      },

      /** Verified claims of the person who logged in; throws when anything doesn't match. The tokens are dropped here. */
      finish: async (flow: OidcFlow, search: string): Promise<Claims> => {
         const config = await getConfig()
         const url = new URL(callbackUrl)
         url.search = search
         const tokens = await oidc.authorizationCodeGrant(config, url, {
            pkceCodeVerifier: flow.verifier,
            expectedState: flow.state,
            expectedNonce: flow.nonce,
            idTokenExpected: true,
         })
         const claims = tokens.claims()!
         if (claims.groups !== undefined && claims.email !== undefined) return claims
         // A provider may return these only from the userinfo endpoint (its `sub` must match).
         return { ...(await oidc.fetchUserInfo(config, tokens.access_token, claims.sub)), ...claims }
      },
   }
}

export type OidcClient = ReturnType<typeof createOidcClient>

const safeCode = (value: unknown) => (typeof value === 'string' && /^\w{1,60}$/.test(value) ? value : undefined)

/** Logs only names and codes: the library's error objects can contain tokens and claims. */
export const logOidcError = (step: string, error: unknown) => {
   const e = (error ?? {}) as { name?: unknown; code?: unknown; error?: unknown; cause?: { code?: unknown } }
   const codes = new Set([e.code, e.error, e.cause?.code].map(safeCode).filter(Boolean))
   console.error(`Pocket ID ${step} failed: ${[...codes].join(' ') || safeCode(e.name) || 'unknown error'}`)
}
