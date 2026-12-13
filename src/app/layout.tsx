import type { Metadata } from 'next'
import { Caveat, Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/theme-provider'
import { LoaderProvider } from './context/LoadingContext'
import { UserProvider } from './context/UserContext'

// Self-hosted at build time by next/font (no request to Google from the browser).
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })
const caveat = Caveat({ subsets: ['latin'], variable: '--font-caveat', weight: ['500', '700'], display: 'swap' })

export const metadata: Metadata = {
   title: { default: 'Task Manager', template: '%s · Task Manager' },
   description: 'Plan your personal and team tasks without wasting paper.',
}

export default function RootLayout({
   children,
}: Readonly<{
   children: React.ReactNode
}>) {
   return (
      <html lang='en' suppressHydrationWarning className={`${jakarta.variable} ${caveat.variable}`}>
         <body>
            <ThemeProvider
               attribute='class'
               defaultTheme='system'
               enableSystem
               disableTransitionOnChange
            >
               <UserProvider>
                  <LoaderProvider>{children}</LoaderProvider>
               </UserProvider>
            </ThemeProvider>
         </body>
      </html>
   )
}
