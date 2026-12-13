'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useUser } from '@/app/context/UserContext'
import { errorClass } from '@/components/app/fieldStyles'
import FormControl from '@/components/custom/FormControl'
import { Button } from '@/components/ui/button'
import { signupSchema, type T_errors } from '@/zod/auth'

export default function Signup() {
   const router = useRouter()
   const { getUserInfo } = useUser()
   const [errors, setErrors] = useState<T_errors>({})
   const [formError, setFormError] = useState<string | null>(null)
   const [pending, setPending] = useState(false)

   const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      const form = new FormData(e.currentTarget)
      const result = signupSchema.safeParse({
         email: form.get('email'),
         password: form.get('password'),
         confirmPassword: form.get('confirm-password'),
      })
      setFormError(null)
      if (!result.success) {
         const f = result.error.flatten().fieldErrors
         const formErrors = result.error.flatten().formErrors
         setErrors({
            email: f.email && ['Enter a valid email address.'],
            password: f.password && [`Your password must ${f.password.map((m) => m.toLowerCase()).join(', ')}.`],
            confirmPassword: f.confirmPassword ?? (formErrors.length ? formErrors : undefined),
         })
         return
      }
      setErrors({})
      setPending(true)
      try {
         const res = await fetch('/api/v1/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(result.data),
         })
         if (!res.ok) {
            const data = await res.json().catch(() => ({}))
            setFormError(
               res.status === 429
                  ? 'Too many sign-ups from this network. Please try again later.'
                  : typeof data.error === 'string'
                    ? data.error
                    : 'Sign-up failed. Please try again.'
            )
            return
         }
         void getUserInfo()
         router.push('/')
         router.refresh()
      } catch {
         setFormError('Could not reach the server. Check your connection and try again.')
      } finally {
         setPending(false)
      }
   }

   return (
      <form onSubmit={onSubmit} noValidate className='grid gap-4'>
         {formError ? (
            <p role='alert' className={errorClass}>
               {formError}
            </p>
         ) : null}
         <FormControl label='Email' type='email' name='email' autoComplete='email' errors={errors.email} autoFocus />
         <FormControl
            label='Password'
            type='password'
            name='password'
            autoComplete='new-password'
            hint='8 or more characters with a letter, a number and a special character.'
            errors={errors.password}
         />
         <FormControl
            label='Repeat password'
            type='password'
            name='confirm-password'
            autoComplete='new-password'
            errors={errors.confirmPassword}
         />
         <Button disabled={pending} type='submit' size='lg' className='mt-2'>
            {pending ? 'Creating account…' : 'Create account'}
         </Button>
      </form>
   )
}
