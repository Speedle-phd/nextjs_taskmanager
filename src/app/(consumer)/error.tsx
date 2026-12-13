'use client' // Error boundaries must be Client Components

import { TriangleAlert } from 'lucide-react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
   useEffect(() => {
      console.error(error)
   }, [error])

   // error.message is not shown: in production it is a generic text, in development it may leak internals.
   return (
      <div role='alert' className='mx-auto mt-10 flex max-w-md flex-col items-center gap-3 rounded-xl border bg-card p-8 text-center'>
         <span className='grid size-12 place-items-center rounded-full bg-destructive-soft text-destructive-soft-foreground'>
            <TriangleAlert aria-hidden className='size-6' />
         </span>
         <h1 className='text-xl font-bold'>Something went wrong</h1>
         <p className='text-muted-foreground'>This page couldn&apos;t load. Try again, and if it keeps happening, reload the app.</p>
         <Button onClick={() => reset()} className='mt-2'>
            Try again
         </Button>
      </div>
   )
}
