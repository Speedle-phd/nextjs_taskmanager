'use client'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import PageHeader from '@/components/app/PageHeader'
import { SETTINGS_SECTIONS } from './sections'

const SettingLayout = ({ children }: { children: React.ReactNode }) => {
   const path = usePathname()
   const section = SETTINGS_SECTIONS.find((s) => s.href === path)
   if (!section) return children

   return (
      <div className='max-w-2xl'>
         <PageHeader
            eyebrow={
               <Link href='/settings' className='inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground'>
                  <ArrowLeft aria-hidden className='size-4' /> Settings
               </Link>
            }
            title={section.title}
            description={section.description}
         />
         <div className='rounded-xl border bg-card p-5 md:p-6'>{children}</div>
      </div>
   )
}

export default SettingLayout
