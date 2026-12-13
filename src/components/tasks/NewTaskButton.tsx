'use client'

import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import TaskFormDialog from './TaskFormDialog'

const NewTaskButton = ({ teamId, label = 'New task' }: { teamId?: string; label?: string }) => {
   const [open, setOpen] = useState(false)
   return (
      <>
         <Button onClick={() => setOpen(true)}>
            <Plus aria-hidden /> {label}
         </Button>
         {open ? <TaskFormDialog teamId={teamId} onClose={() => setOpen(false)} /> : null}
      </>
   )
}

export default NewTaskButton
