'use client'
import { useRouter } from 'next/navigation'
import { generate } from 'random-words'
import { useId, useState } from 'react'
import { toast } from 'react-toastify'
import { labelClass } from '@/components/app/fieldStyles'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const DeleteAccount = () => {
   const router = useRouter()
   const id = useId()
   // Generated once per visit (it used to change on every keystroke).
   const [phrase] = useState(() => generate({ exactly: 3, join: '-' }))
   const [typed, setTyped] = useState('')
   const [pending, setPending] = useState(false)
   const matches = typed.trim() === phrase

   const onSubmit = async (e: React.FormEvent) => {
      e.preventDefault()
      if (!matches) return
      setPending(true)
      try {
         const res = await fetch('/api/v1/account/delete', { method: 'DELETE' })
         if (!res.ok) throw new Error('Failed to delete account')
         toast.success('Your account was deleted')
         router.push('/login')
         router.refresh()
      } catch {
         toast.error('Could not delete your account. Please try again later.')
         setPending(false)
      }
   }

   return (
      <form onSubmit={onSubmit} className='grid gap-5'>
         <p className='text-muted-foreground'>
            Your account is closed and you are signed out. You can&apos;t log in with it afterwards.
         </p>
         <div className='grid gap-1.5'>
            <label htmlFor={id} className={labelClass}>
               To confirm, type <strong className='font-mono font-semibold select-all'>{phrase}</strong>
            </label>
            <Input id={id} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete='off' spellCheck={false} />
         </div>
         <Button type='submit' variant='destructive' disabled={!matches || pending} className='justify-self-start'>
            {pending ? 'Deleting…' : 'Delete my account'}
         </Button>
      </form>
   )
}

export default DeleteAccount
