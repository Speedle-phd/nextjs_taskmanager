This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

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
npm test           # unit tests (Node's built-in test runner via tsx): session, email-link tokens, rate limit, task dates/filters, theme tokens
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