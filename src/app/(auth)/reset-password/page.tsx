'use client'
import FormControl from '@/components/custom/FormControl'
import { Button } from '@/components/ui/button'
import { passwordSchema } from '@/zod/auth'
import { useRouter, useSearchParams } from 'next/navigation'
import { FormEvent, Suspense, useState } from 'react'
import { toast } from 'react-toastify'

// Opened from the password-reset email: /reset-password?token=...
function ResetPasswordForm() {
   const token = useSearchParams().get('token') ?? ''
   const router = useRouter()
   const [pending, setPending] = useState(false)

   const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      const form = new FormData(e.currentTarget)
      const password = String(form.get('password') ?? '')
      if (password !== form.get('confirm-password')) return toast.error('Passwords do not match')
      const parsed = passwordSchema.safeParse(password)
      if (!parsed.success) return toast.error(`Your password must ${parsed.error.issues[0].message.toLowerCase()}`)

      setPending(true)
      try {
         const res = await fetch('/api/v1/auth/reset-password', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ token, password }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok) throw new Error(data.error ?? 'Failed to reset the password')
         toast.success(data.message ?? 'Password changed. You can log in now.')
         router.push('/login')
      } catch (error) {
         toast.error(error instanceof Error ? error.message : 'Failed to reset the password')
      } finally {
         setPending(false)
      }
   }

   if (!token) {
      return <p className='p-4 text-center'>This reset link is incomplete. Please request a new one from the login page.</p>
   }
   return (
      <form onSubmit={onSubmit}>
         <div className='flex flex-col gap-4 p-4'>
            <FormControl label='New password' type='password' name='password' />
            <FormControl label='Confirm new password' type='password' name='confirm-password' />
            <Button disabled={pending} type='submit' className='cursor-pointer'>
               Save new password
            </Button>
         </div>
      </form>
   )
}

export default function ResetPassword() {
   return (
      <Suspense>
         <ResetPasswordForm />
      </Suspense>
   )
}
