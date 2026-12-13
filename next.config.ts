import type { NextConfig } from "next";

const nextConfig: NextConfig = {
   // Pin the workspace root to this project: a stray lockfile in a parent folder
   // (e.g. the home directory) would otherwise be picked as the root.
   turbopack: {
      root: __dirname,
   },
   outputFileTracingRoot: __dirname,
   async headers() {
      return [
         // The reset link carries its token in the URL: never pass it on in a Referer header.
         { source: '/reset-password', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
      ]
   },
   eslint: {
      // Warning: This allows production builds to successfully complete even if
      // your project has ESLint errors.
      ignoreDuringBuilds: true,
   },
}

export default nextConfig;
