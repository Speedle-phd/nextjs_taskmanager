'use client'

import { useSyncExternalStore } from 'react'

// One shared clock, refreshed each minute. The server render gets null: "today" depends on the
// viewer's time zone, so date-relative text is only rendered in the browser (no hydration mismatch).
let current: Date | null = null
const read = () => {
   const now = Date.now()
   if (!current || now - current.getTime() >= 60_000) current = new Date(now)
   return current
}
const subscribe = (onChange: () => void) => {
   const timer = setInterval(onChange, 60_000)
   return () => clearInterval(timer)
}

export const useNow = (): Date | null => useSyncExternalStore(subscribe, read, () => null)
