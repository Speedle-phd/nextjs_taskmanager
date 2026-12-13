import { cn } from '@/lib/utils'

type Props = {
   title: React.ReactNode
   description?: React.ReactNode
   /** Small line above the title, e.g. a back link. */
   eyebrow?: React.ReactNode
   actions?: React.ReactNode
   className?: string
}

const PageHeader = ({ title, description, eyebrow, actions, className }: Props) => (
   <header className={cn('mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4', className)}>
      <div className='min-w-0'>
         {eyebrow ? <div className='mb-2'>{eyebrow}</div> : null}
         <h1 className='text-2xl font-bold tracking-tight break-words md:text-3xl'>{title}</h1>
         {description ? <p className='mt-1 text-muted-foreground'>{description}</p> : null}
      </div>
      {actions ? <div className='flex flex-wrap gap-2'>{actions}</div> : null}
   </header>
)

export default PageHeader
