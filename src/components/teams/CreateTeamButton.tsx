'use client'

import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import TeamFormDialog from './TeamFormDialog'

const CreateTeamButton = ({ label = 'Create team' }: { label?: string }) => {
   const [open, setOpen] = useState(false)
   return (
      <>
         <Button onClick={() => setOpen(true)}>
            <Plus aria-hidden /> {label}
         </Button>
         {open ? <TeamFormDialog onClose={() => setOpen(false)} /> : null}
      </>
   )
}

export default CreateTeamButton
