'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { cn } from '@/lib/utils'

/**
 * Icon and label are picked by CSS (`dark:`), so the server render matches the client
 * whatever theme the visitor has stored: no hydration mismatch, no flash.
 */
const ThemeToggle = ({ showLabel = false, className }: { showLabel?: boolean; className?: string }) => {
   const { resolvedTheme, setTheme } = useTheme()

   return (
      <button
         type='button'
         onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
         className={cn(
            'inline-flex min-h-11 min-w-11 items-center justify-center gap-3 rounded-md text-sm font-medium transition-colors duration-150 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            showLabel && 'w-full justify-start px-3',
            className
         )}
      >
         <Moon aria-hidden className='size-5 dark:hidden' />
         <Sun aria-hidden className='hidden size-5 dark:block' />
         <span className={cn(!showLabel && 'sr-only')}>
            <span className='dark:hidden'>Dark mode</span>
            <span className='hidden dark:inline'>Light mode</span>
         </span>
      </button>
   )
}

export default ThemeToggle
