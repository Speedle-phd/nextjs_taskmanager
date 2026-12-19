This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, copy `.env.example` to `.env`, fill it in and create the tables (`npm run db:migrate`).
`DATABASE_URL` must point to a database used only by this app.
Then run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3001](http://localhost:3001) with your browser to see the result. (Dev runs on 3001 because editor extensions such as Live Preview often take 3000; production still uses 3000.)

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Checks

```bash
npx tsc --noEmit   # types
npm run lint       # ESLint (flat config, eslint-config-next)
npm test           # unit tests (Node's built-in test runner via tsx): session, email-link tokens, Pocket ID login, rate limit, task dates/filters, theme tokens
```

CI runs all three on every push and pull request.

## Security notes

- Sessions: HS256 JWT in an `HttpOnly`, `SameSite=Lax` cookie (`Secure` when `BASE_URL` is https),
  re-issued at most once an hour. Logout clears the cookie; a token stays valid until it expires
  (no server-side revocation yet).
- Every API route takes the user id from the session and checks ownership or team membership in the
  query; other people's data answers 404. Mutating `/api` requests from another site are rejected (403).
- Email verification and password reset use signed, expiring links (24 h / 30 min); a reset link stops
  working once the password has changed. Login, signup and reset are rate limited per IP and account
  (in memory, so per app instance).

## Login with Pocket ID

Optional, next to the password login (OpenID Connect: authorization code flow with PKCE, state and
nonce). It is on when all three settings are in `.env`; otherwise the button and the settings section
are hidden and the routes answer 404. Settings that are only partly there are named in the server log.

| Setting | Value |
|---|---|
| `OIDC_ISSUER` | Address of Pocket ID, e.g. `https://id.speedle.dev` (https; http only for localhost) |
| `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET` | From the client created in Pocket ID |
| `BASE_URL` | Public address of this app; the callback and all redirects are built from it |

- Callback address to register in Pocket ID: `<BASE_URL>/api/v1/auth/oidc/callback`. In development
  that is `http://localhost:3001/api/v1/auth/oidc/callback`, with `BASE_URL=http://localhost:3001`.
- Only members of the Pocket ID group `taskmanager-users` (exact name) can log in or connect.
- An account is found by the permanent Pocket ID user id (`users.oidcSubject`), never by email. The
  first login creates an account; if the email already has one, the person logs in with the password
  and connects Pocket ID under Settings → Pocket ID.
- Name and email are copied only when the account is created. Roles, teams and tasks stay in this app.
- The group is checked at login. Someone removed from it stays logged in as long as they keep using
  the app (the session is renewed), and an account that also has a password can still log in with that.
- Accounts without a password can't get one through the password reset. A deleted account stays
  closed for Pocket ID logins.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deployment

Production runs with Docker Compose on our own server; every push to `main` is checked,
built and deployed by GitHub Actions. See [DEPLOY.md](DEPLOY.md).

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.


## TODO

- Refresh token
- When changing email you need to verify that email again
- Middleware when not verified to be redirected to landing page