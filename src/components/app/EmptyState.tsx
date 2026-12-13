import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

type Props = { icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string }

const EmptyState = ({ icon: Icon, title, children, action, className }: Props) => (
   <div
      className={cn(
         'flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center',
         className
      )}
   >
      <span className='grid size-12 place-items-center rounded-full bg-accent text-accent-foreground'>
         <Icon aria-hidden className='size-6' />
      </span>
      <h2 className='font-semibold'>{title}</h2>
      {children ? <div className='max-w-sm text-sm text-muted-foreground'>{children}</div> : null}
      {action}
   </div>
)

export default EmptyState
