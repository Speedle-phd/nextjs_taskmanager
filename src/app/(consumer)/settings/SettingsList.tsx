'use client'
import { ChevronRight, LogOut } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import PageHeader from '@/components/app/PageHeader'
import ThemeToggle from '@/components/shell/ThemeToggle'
import { useUser } from '@/app/context/UserContext'
import { cn } from '@/lib/utils'
import { SETTINGS_SECTIONS } from './sections'

const rowClass =
   'flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left transition-colors duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50'

const SettingsList = ({ ssoEnabled }: { ssoEnabled: boolean }) => {
   const router = useRouter()
   const { email } = useUser()

   const logout = async () => {
      await fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => undefined)
      router.push('/login')
      router.refresh()
   }

   return (
      <div className='max-w-2xl'>
         <PageHeader title='Settings' description={email ? `Signed in as ${email}` : undefined} />
         <ul className='divide-y overflow-hidden rounded-xl border bg-card' role='list'>
            {SETTINGS_SECTIONS.filter((section) => ssoEnabled || !section.ssoOnly).map(({ href, title, description, icon: Icon, danger }) => (
               <li key={href}>
                  <Link href={href} className={rowClass}>
                     <span
                        className={cn(
                           'grid size-10 shrink-0 place-items-center rounded-lg',
                           danger ? 'bg-destructive-soft text-destructive-soft-foreground' : 'bg-accent text-accent-foreground'
                        )}
                     >
                        <Icon aria-hidden className='size-5' />
                     </span>
                     <span className='min-w-0 flex-1'>
                        <span className='block font-medium'>{title}</span>
                        <span className='block text-sm text-muted-foreground'>{description}</span>
                     </span>
                     <ChevronRight aria-hidden className='size-5 text-muted-foreground' />
                  </Link>
               </li>
            ))}
         </ul>

         <h2 className='mt-8 mb-3 text-sm font-semibold text-muted-foreground'>This device</h2>
         <div className='divide-y overflow-hidden rounded-xl border bg-card'>
            <ThemeToggle showLabel className='min-h-16 rounded-none px-4 hover:bg-accent hover:text-accent-foreground' />
            <button type='button' onClick={logout} className={rowClass}>
               <LogOut aria-hidden className='size-5' />
               <span className='font-medium'>Log out</span>
            </button>
         </div>
      </div>
   )
}

export default SettingsList
