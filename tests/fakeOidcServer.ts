import { createHash, randomUUID } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { exportJWK, generateKeyPair, SignJWT, type JWTPayload } from 'jose'

// A minimal OpenID provider for tests: discovery, keys, token (checks client secret, callback
// address and PKCE) and userinfo. `authorize` plays the person logging in.
export const FAKE_CLIENT = { id: 'test-client', secret: 'test-client-secret' }

type Grant = { claims: JWTPayload; userinfo?: JWTPayload; redirectUri: string; challenge: string; nonce: string }

export const startFakeOidcServer = async (port = 0) => {
   const { publicKey, privateKey } = await generateKeyPair('RS256')
   const foreignKey = (await generateKeyPair('RS256')).privateKey
   const grants = new Map<string, Grant>()
   const userinfoByToken = new Map<string, JWTPayload>()
   const state = { down: false, signWithForeignKey: false, requests: [] as string[] }
   let issuer = ''

   const json = (res: ServerResponse, status: number, body: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))
   }
   const readBody = async (req: IncomingMessage) => {
      let text = ''
      for await (const chunk of req) text += chunk
      return new URLSearchParams(text)
   }

   const token = async (req: IncomingMessage, res: ServerResponse) => {
      const body = await readBody(req)
      const grant = grants.get(body.get('code') ?? '')
      grants.delete(body.get('code') ?? '')
      const challenge = createHash('sha256').update(body.get('code_verifier') ?? '').digest('base64url')
      if (body.get('client_id') !== FAKE_CLIENT.id || body.get('client_secret') !== FAKE_CLIENT.secret) {
         return json(res, 401, { error: 'invalid_client' })
      }
      if (!grant || grant.challenge !== challenge || grant.redirectUri !== body.get('redirect_uri')) {
         return json(res, 400, { error: 'invalid_grant' })
      }
      const accessToken = randomUUID()
      if (grant.userinfo) userinfoByToken.set(accessToken, grant.userinfo)
      const idToken = await new SignJWT({ ...grant.claims, nonce: grant.nonce })
         .setProtectedHeader({ alg: 'RS256', kid: 'test' })
         .setIssuer(issuer)
         .setAudience(FAKE_CLIENT.id)
         .setIssuedAt()
         .setExpirationTime('5m')
         .sign(state.signWithForeignKey ? foreignKey : privateKey)
      json(res, 200, { access_token: accessToken, token_type: 'Bearer', expires_in: 300, id_token: idToken })
   }

   const server = createServer(async (req, res) => {
      const { pathname } = new URL(req.url!, issuer)
      state.requests.push(pathname)
      if (state.down) return json(res, 503, { error: 'down' })
      if (pathname === '/.well-known/openid-configuration') {
         return json(res, 200, {
            issuer,
            authorization_endpoint: `${issuer}/authorize`,
            token_endpoint: `${issuer}/token`,
            userinfo_endpoint: `${issuer}/userinfo`,
            jwks_uri: `${issuer}/jwks`,
            response_types_supported: ['code'],
            subject_types_supported: ['public'],
            id_token_signing_alg_values_supported: ['RS256'],
            code_challenge_methods_supported: ['S256'],
            authorization_response_iss_parameter_supported: true,
         })
      }
      if (pathname === '/jwks') {
         return json(res, 200, { keys: [{ ...(await exportJWK(publicKey)), kid: 'test', alg: 'RS256', use: 'sig' }] })
      }
      if (pathname === '/token') return token(req, res)
      if (pathname === '/userinfo') {
         const info = userinfoByToken.get(req.headers.authorization?.replace(/^Bearer /i, '') ?? '')
         return info ? json(res, 200, info) : json(res, 401, { error: 'invalid_token' })
      }
      json(res, 404, { error: 'not_found' })
   })
   await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve))
   issuer = `http://127.0.0.1:${(server.address() as AddressInfo).port}`

   return {
      issuer,
      state,
      /** Query string the provider sends to the callback after this person logged in. */
      authorize: (
         authorizationUrl: string,
         claims: JWTPayload,
         options: { nonce?: string; state?: string; userinfo?: JWTPayload } = {}
      ) => {
         const params = new URL(authorizationUrl).searchParams
         const code = randomUUID()
         grants.set(code, {
            claims,
            userinfo: options.userinfo,
            redirectUri: params.get('redirect_uri')!,
            challenge: params.get('code_challenge')!,
            nonce: options.nonce ?? params.get('nonce')!,
         })
         return `?${new URLSearchParams({ code, state: options.state ?? params.get('state')!, iss: issuer })}`
      },
      close: () => {
         server.closeAllConnections()
         return new Promise((resolve) => server.close(resolve))
      },
   }
}
