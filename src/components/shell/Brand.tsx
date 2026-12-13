import { Leaf } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const Brand = ({ className, href = '/' }: { className?: string; href?: string }) => (
   <Link
      href={href}
      className={cn(
         'inline-flex items-center gap-2 rounded-md font-bold tracking-tight focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
         className
      )}
   >
      <span className='grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground'>
         <Leaf aria-hidden className='size-4' />
      </span>
      <span>Task Manager</span>
   </Link>
)

export default Brand
