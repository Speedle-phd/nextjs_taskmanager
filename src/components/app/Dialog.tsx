'use client'

import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { cn } from '@/lib/utils'

type Props = {
   title: string
   description?: React.ReactNode
   onClose: () => void
   children: React.ReactNode
   className?: string
   /** Where focus goes on close when the opener is gone (e.g. a menu item that opened the dialog). */
   returnFocusTo?: React.RefObject<HTMLElement | null>
}

/**
 * Modal built on the native <dialog>: the browser traps focus, makes the page inert and closes on
 * Escape. Mount it to open it; `onClose` unmounts it. Focus goes to the first `[data-autofocus]`
 * element (or the close button) and back to the opener afterwards.
 */
const Dialog = ({ title, description, onClose, children, className, returnFocusTo }: Props) => {
   const ref = useRef<HTMLDialogElement>(null)
   const titleId = useId()
   const descriptionId = useId()

   const returnRef = useRef(returnFocusTo)
   useEffect(() => {
      const dialog = ref.current
      if (!dialog) return
      const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
      const fallback = returnRef.current
      dialog.showModal()
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
      return () => {
         dialog.close()
         const target = opener?.isConnected ? opener : fallback?.current
         target?.focus()
      }
   }, [])

   return (
      <dialog
         ref={ref}
         aria-labelledby={titleId}
         aria-describedby={description ? descriptionId : undefined}
         onCancel={(e) => {
            e.preventDefault()
            onClose()
         }}
         onClick={(e) => {
            // A click on the backdrop lands on the <dialog> itself.
            if (e.target === e.currentTarget) onClose()
         }}
         className={cn(
            'm-auto max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border bg-popover p-0 text-popover-foreground shadow-xl backdrop:bg-foreground/40 open:animate-in open:fade-in-0 open:zoom-in-95',
            className
         )}
      >
         <div className='flex flex-col gap-4 p-5 sm:p-6'>
            <header className='flex items-start justify-between gap-4'>
               <div className='grid gap-1'>
                  <h2 id={titleId} className='text-lg font-semibold leading-tight'>
                     {title}
                  </h2>
                  {description ? (
                     <p id={descriptionId} className='text-sm text-muted-foreground'>
                        {description}
                     </p>
                  ) : null}
               </div>
               <button
                  type='button'
                  onClick={onClose}
                  className='-m-2 inline-flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
               >
                  <X aria-hidden className='size-5' />
                  <span className='sr-only'>Close</span>
               </button>
            </header>
            {children}
         </div>
      </dialog>
   )
}

export default Dialog
