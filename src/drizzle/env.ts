
import { z } from 'zod';

// Blank counts as missing, e.g. `OIDC_ISSUER=` without a value.
const optionalSetting = z.string().trim().optional().transform((value) => value || undefined)

const envSchema = z.object({
   DATABASE_URL: z.string().url(),
   JWT_SECRET: z.string().min(1),
   JWT_EXPIRATION_TIME: z.string().min(1).default('24h'),
   EMAIL_TOKEN: z.string().min(1),
   BASE_URL: z.string().url().default('http://localhost:3000'),
   // Login with Pocket ID: off unless all three are set (src/features/oidc/settings.ts).
   OIDC_ISSUER: optionalSetting,
   OIDC_CLIENT_ID: optionalSetting,
   OIDC_CLIENT_SECRET: optionalSetting,
})

export const env = envSchema.parse(process.env)