// In-memory fixed-window limiter. Enough for the single app container this runs in;
// a second instance would need a shared store (e.g. Postgres or Redis).
const windows = new Map<string, { count: number; resetAt: number }>()

/** Counts one attempt for `key`; false once `limit` attempts happened within `windowMs`. */
export const rateLimit = (key: string, limit: number, windowMs: number, now = Date.now()) => {
   const entry = windows.get(key)
   if (!entry || entry.resetAt <= now) {
      windows.set(key, { count: 1, resetAt: now + windowMs })
      if (windows.size > 10_000) {
         for (const [k, v] of windows) if (v.resetAt <= now) windows.delete(k)
      }
      return true
   }
   entry.count += 1
   return entry.count <= limit
}

/** Best-effort client IP behind the reverse proxy. */
export const clientIp = (req: Request) =>
   req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown'

export const tooManyRequests = () =>
   Response.json({ error: 'Too many attempts. Please wait a moment and try again.' }, { status: 429 })
