'use client'

import { LogOut } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { ToastContainer } from 'react-toastify'
import { useUser } from '@/app/context/UserContext'
import { useLoader } from '@/app/context/LoadingContext'
import Loader from '@/components/custom/Loader'
import { cn } from '@/lib/utils'
import Brand from './Brand'
import ThemeToggle from './ThemeToggle'
import { NAV_ITEMS, isCurrent } from './nav'

const useLogout = () => {
   const router = useRouter()
   return async () => {
      // The session cookie is HttpOnly: only the server can delete it.
      await fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => undefined)
      router.push('/login')
      router.refresh()
   }
}

const itemClass =
   'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'

const AppShell = ({ children }: { children: React.ReactNode }) => {
   const path = usePathname()
   const { resolvedTheme } = useTheme()
   const { isVisible } = useLoader()
   const { firstname, lastname, email } = useUser()
   const logout = useLogout()
   const name = `${firstname} ${lastname}`.trim()

   return (
      <div className='min-h-dvh'>
         <a
            href='#main'
            className='sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-60 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground'
         >
            Skip to content
         </a>

         {/* Desktop sidebar */}
         <aside className='fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex'>
            <div className='px-5 py-5'>
               <Brand />
            </div>
            <nav aria-label='Main' className='flex-1 px-3'>
               <ul className='flex flex-col gap-1'>
                  {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                     const current = isCurrent(href, path)
                     return (
                        <li key={href}>
                           <Link
                              href={href}
                              aria-current={current ? 'page' : undefined}
                              className={cn(
                                 itemClass,
                                 current
                                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                                    : 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                              )}
                           >
                              <Icon aria-hidden className='size-5' />
                              {label}
                           </Link>
                        </li>
                     )
                  })}
               </ul>
            </nav>
            <div className='flex flex-col gap-1 border-t border-sidebar-border px-3 py-4'>
               {email ? (
                  <div className='mb-2 px-3'>
                     <p className='truncate text-sm font-semibold'>{name}</p>
                     <p className='truncate text-xs text-muted-foreground'>{email}</p>
                  </div>
               ) : null}
               <ThemeToggle showLabel />
               <button
                  type='button'
                  onClick={logout}
                  className={cn(itemClass, 'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground')}
               >
                  <LogOut aria-hidden className='size-5' />
                  Log out
               </button>
               <p className='mt-3 px-3 text-xs text-muted-foreground'>Made with ♥ by Speedle.dev</p>
            </div>
         </aside>

         {/* Phone top bar */}
         <header className='sticky top-0 z-40 flex h-14 items-center justify-between border-b border-sidebar-border bg-sidebar px-3 pt-[env(safe-area-inset-top)] text-sidebar-foreground md:hidden'>
            <Brand />
            <div className='flex items-center'>
               <ThemeToggle />
               <button
                  type='button'
                  onClick={logout}
                  className='inline-flex size-11 items-center justify-center rounded-md hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
               >
                  <LogOut aria-hidden className='size-5' />
                  <span className='sr-only'>Log out</span>
               </button>
            </div>
         </header>

         <main id='main' tabIndex={-1} className='pb-24 outline-none md:pb-10 md:pl-64'>
            <div className='mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-10'>{children}</div>
         </main>

         {/* Phone bottom nav */}
         <nav
            aria-label='Main'
            className='fixed inset-x-0 bottom-0 z-40 border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] md:hidden'
         >
            <ul className='grid grid-cols-5'>
               {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                  const current = isCurrent(href, path)
                  return (
                     <li key={href}>
                        <Link
                           href={href}
                           aria-current={current ? 'page' : undefined}
                           className={cn(
                              'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-medium focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50',
                              current ? 'text-sidebar-accent-foreground' : 'text-muted-foreground'
                           )}
                        >
                           <span
                              className={cn(
                                 'grid h-7 w-12 place-items-center rounded-full transition-colors duration-150',
                                 current && 'bg-sidebar-accent'
                              )}
                           >
                              <Icon aria-hidden className='size-5' />
                           </span>
                           {label}
                        </Link>
                     </li>
                  )
               })}
            </ul>
         </nav>

         <ToastContainer theme={resolvedTheme === 'dark' ? 'dark' : 'light'} position='top-center' />
         {isVisible ? <Loader /> : null}
      </div>
   )
}

export default AppShell
