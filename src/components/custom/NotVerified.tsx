'use client'
import { MailCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'react-toastify'
import { errorClass } from '@/components/app/fieldStyles'
import { Button } from '@/components/ui/button'

type Props = {
   email: string
   linkFailed?: boolean
}

const NotVerified = ({ email, linkFailed }: Props) => {
   const router = useRouter()
   const [sending, setSending] = useState(false)

   const handleResend = async () => {
      setSending(true)
      try {
         // The server builds the email and link itself, only for the logged-in user.
         const res = await fetch('/api/v1/auth/resend-verification', { method: 'POST' })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) throw new Error(data.error ?? 'Failed to send email')
         toast.success(data.message ?? 'Verification email sent')
      } catch (error) {
         toast.error(error instanceof Error ? error.message : 'Error sending email. Please try again later.')
      } finally {
         setSending(false)
      }
   }

   return (
      <div className='mx-auto mt-6 max-w-lg rounded-xl border bg-card p-6 text-center md:mt-16 md:p-8'>
         <span className='mx-auto grid size-14 place-items-center rounded-full bg-accent text-accent-foreground'>
            <MailCheck aria-hidden className='size-7' />
         </span>
         <h1 className='mt-4 text-2xl font-bold'>Confirm your email</h1>
         {linkFailed ? (
            <p role='alert' className={`${errorClass} mt-4`}>
               That link is invalid or has expired. Request a new one below.
            </p>
         ) : null}
         <p className='mt-3 text-muted-foreground'>
            We sent a link to <strong className='break-all text-foreground'>{email}</strong>. Open it to start
            planning. Nothing there? Check your spam folder or send it again.
         </p>
         <div className='mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center'>
            <Button onClick={handleResend} disabled={sending}>
               {sending ? 'Sending…' : 'Send the link again'}
            </Button>
            <Button variant='outline' onClick={() => router.refresh()}>
               I&apos;ve confirmed it
            </Button>
         </div>
      </div>
   )
}

export default NotVerified
