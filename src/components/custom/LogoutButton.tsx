'use client'
import { useRouter } from 'next/navigation'
import { Button } from '../ui/button'
import { LogOut } from 'lucide-react'
import CustomTooltip from './CustomTooltip'

const LogoutButton = () => {
   const router = useRouter()

   const handleLogout = async () => {
      // The session cookie is HttpOnly: only the server can delete it.
      await fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => undefined)
      router.push('/login')
      router.refresh()
   }

   return (
      <CustomTooltip message="Logout">
               <Button onClick={handleLogout} className='cursor-pointer' aria-label='Logout'>
                  <LogOut />
               </Button>
      </CustomTooltip>

   )
}

export default LogoutButton
