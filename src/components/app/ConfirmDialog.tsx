'use client'

import Dialog from './Dialog'
import { Button } from '@/components/ui/button'

type Props = {
   title: string
   description: React.ReactNode
   confirmLabel: string
   pending?: boolean
   onConfirm: () => void
   onClose: () => void
   returnFocusTo?: React.RefObject<HTMLElement | null>
}

/** Asks before a destructive action; the safe choice gets focus first. */
const ConfirmDialog = ({ title, description, confirmLabel, pending, onConfirm, onClose, returnFocusTo }: Props) => (
   <Dialog title={title} description={description} onClose={onClose} returnFocusTo={returnFocusTo}>
      <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
         <Button type='button' variant='outline' onClick={onClose} data-autofocus>
            Cancel
         </Button>
         <Button type='button' variant='destructive' onClick={onConfirm} disabled={pending}>
            {pending ? 'Working…' : confirmLabel}
         </Button>
      </div>
   </Dialog>
)

export default ConfirmDialog
