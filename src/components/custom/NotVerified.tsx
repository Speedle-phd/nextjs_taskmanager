'use client'
import { useRouter } from 'next/navigation'
import Underline from './Underline'
import { toast } from 'react-toastify'

type Props = {
   email: string
   linkFailed?: boolean
}

const NotVerified = ({ email, linkFailed }: Props) => {
   const router = useRouter()
   const handleRefresh = () => {
      router.refresh()
   }
   const handleResend = async () => {
      try {
         // The server builds the email and link itself, only for the logged-in user.
         const res = await fetch('/api/v1/auth/resend-verification', { method: 'POST' })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) {
            throw new Error(data.error ?? 'Failed to send email')
         }
         toast.success(data.message ?? 'Verification email sent successfully')
      } catch (error) {
         toast.error(error instanceof Error ? error.message : 'Error sending email. Please try again later.')
      }
   }

   return (
      <div className='flex h-screen w-full items-center justify-center mx-2'>
         <div className='flex flex-col items-center justify-center gap-4 rounded-lg bg-accent p-8 shadow-md w-[clamp(20rem,80vw,40rem)]'>
            <h1 className='text-center text-3xl font-bold'>
               Verification Required
            </h1>
            {linkFailed && (
               <p role='alert' className='text-center text-lg font-semibold'>
                  That verification link is invalid or has expired. Please request a new one below.
               </p>
            )}
            <p className='text-center text-lg'>
               Please verify your email address <strong>{email}</strong> to access this page.
            </p>
            <p className='text-center text-lg'>
               If you haven&apos;t received the verification email, please check
               your spam folder or click the button below to resend it.
            </p>

            <button
               className='cursor-pointer rounded-md bg-amber-300 px-4 py-2 text-black hover:bg-amber-400'
               onClick={handleResend}
            >
               Resend Verification Email
            </button>

            <Underline color={'bg-black'} />
            <p className='text-center text-lg'>
               You might wanna refresh the page after verifying your email.
            </p>
            <button
               className='cursor-pointer rounded-md bg-teal-300 px-4 py-2 text-black hover:bg-teal-400'
               onClick={handleRefresh}
            >
               Refresh page
            </button>
         </div>
      </div>
   )
}

export default NotVerified
