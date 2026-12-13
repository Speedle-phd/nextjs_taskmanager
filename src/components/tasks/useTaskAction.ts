'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'react-toastify'

/** Runs a task request, refreshes the server-rendered lists and reports the outcome in a toast. */
export const useTaskAction = () => {
   const router = useRouter()
   const [pending, setPending] = useState(false)

   const run = async (request: () => Promise<unknown>, success: string) => {
      setPending(true)
      try {
         await request()
         toast.success(success)
         router.refresh()
         return true
      } catch (error) {
         toast.error(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
         return false
      } finally {
         setPending(false)
      }
   }

   return { run, pending }
}
