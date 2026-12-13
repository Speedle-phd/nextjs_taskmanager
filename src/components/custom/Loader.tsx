import { LoaderCircle } from 'lucide-react'

/** Blocking overlay while a change is saved. */
const Loader = () => (
   <div className='fixed inset-0 z-70 grid place-items-center bg-background/60' role='status' aria-live='polite'>
      <div className='flex items-center gap-3 rounded-full border bg-popover px-5 py-3 text-sm font-medium text-popover-foreground shadow-lg'>
         <LoaderCircle aria-hidden className='size-5 animate-spin text-primary' />
         Saving…
      </div>
   </div>
)

export default Loader
