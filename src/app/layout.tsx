import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { ThemeProvider } from '@/components/theme-provider'
import { LoaderProvider } from './context/LoadingContext'
import { UserProvider } from './context/UserContext'

// From npm packages, not next/font/google: that downloads them in every build, which fails when Google doesn't answer.
const jakarta = localFont({
   src: '../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2',
   variable: '--font-jakarta',
   weight: '200 800',
   display: 'swap',
})
const caveat = localFont({
   src: '../../node_modules/@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2',
   variable: '--font-caveat',
   weight: '400 700',
   display: 'swap',
})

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
