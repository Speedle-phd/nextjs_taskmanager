'use client'

import { Leaf } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTheme } from 'next-themes'
import { ToastContainer } from 'react-toastify'
import ThemeToggle from '@/components/shell/ThemeToggle'

const COPY: Record<string, { title: string; subtitle: string }> = {
   '/login': { title: 'Welcome back', subtitle: 'Log in to see what is on your plate today.' },
   '/signup': { title: 'Create your account', subtitle: 'Free, and it takes less than a minute.' },
   '/reset-password': { title: 'Choose a new password', subtitle: 'You will use it the next time you log in.' },
}

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
   const { resolvedTheme } = useTheme()
   const path = usePathname()
   const copy = COPY[path] ?? COPY['/login']

   return (
      <>
         <div className='grid min-h-dvh md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]'>
            <aside className='relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground md:flex'>
               <div className='flex items-center gap-2 font-bold'>
                  <span className='grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground'>
                     <Leaf aria-hidden className='size-5' />
                  </span>
                  Task Manager
               </div>
               <div className='max-w-sm'>
                  <p className='font-hand text-4xl leading-tight font-bold text-sidebar-accent-foreground'>
                     Manage your tasks while saving some paper to rescue the forests.
                  </p>
                  <ul className='mt-8 grid gap-2 text-sm text-muted-foreground'>
                     <li>Personal and team tasks in one place</li>
                     <li>See what is due and what is late at a glance</li>
                     <li>Sticky notes for everything else</li>
                  </ul>
               </div>
               <p className='text-xs text-muted-foreground'>Made with ♥ by Speedle.dev</p>
               <Leaf aria-hidden className='pointer-events-none absolute -right-16 -bottom-16 size-72 rotate-12 text-sidebar-accent' />
            </aside>

            <main className='flex flex-col px-5 py-6 md:px-10'>
               <div className='flex items-center justify-between'>
                  <span className='flex items-center gap-2 font-bold md:invisible'>
                     <span className='grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground'>
                        <Leaf aria-hidden className='size-4' />
                     </span>
                     Task Manager
                  </span>
                  <ThemeToggle />
               </div>
               <div className='mx-auto my-auto w-full max-w-sm py-10'>
                  <h1 className='text-2xl font-bold tracking-tight md:text-3xl'>{copy.title}</h1>
                  <p className='mt-1 mb-8 text-muted-foreground'>{copy.subtitle}</p>
                  {children}
                  {path !== '/reset-password' ? (
                     <p className='mt-8 text-center text-sm text-muted-foreground'>
                        {path === '/signup' ? 'Already have an account?' : 'New here?'}{' '}
                        <Link
                           href={path === '/signup' ? '/login' : '/signup'}
                           className='font-semibold text-primary underline-offset-4 hover:underline'
                        >
                           {path === '/signup' ? 'Log in' : 'Create an account'}
                        </Link>
                     </p>
                  ) : (
                     <p className='mt-8 text-center text-sm'>
                        <Link href='/login' className='font-semibold text-primary underline-offset-4 hover:underline'>
                           Back to login
                        </Link>
                     </p>
                  )}
               </div>
            </main>
         </div>
         <ToastContainer theme={resolvedTheme === 'dark' ? 'dark' : 'light'} position='top-center' />
      </>
   )
}
