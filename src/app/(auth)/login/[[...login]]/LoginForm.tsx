'use client'
import { Fingerprint } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useId, useRef, useState } from 'react'
import { z } from 'zod'
import { useUser } from '@/app/context/UserContext'
import Dialog from '@/components/app/Dialog'
import { errorClass } from '@/components/app/fieldStyles'
import FormControl from '@/components/custom/FormControl'
import { Button } from '@/components/ui/button'
import { loginSchema } from '@/zod/auth'

type Errors = { email?: string[]; password?: string[] }

const ForgotPasswordDialog = ({ email, onClose }: { email: string; onClose: () => void }) => {
   const id = useId()
   const [sent, setSent] = useState(false)
   const [error, setError] = useState<string | null>(null)
   const [pending, setPending] = useState(false)

   const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      const parsed = z.string().trim().email().safeParse(new FormData(e.currentTarget).get('email'))
      if (!parsed.success) return setError('Enter the email address you signed up with.')
      setError(null)
      setPending(true)
      try {
         const res = await fetch('/api/v1/auth/reset-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: parsed.data }),
         })
         if (res.status === 429) throw new Error('Too many requests. Please wait a while and try again.')
         if (!res.ok) throw new Error('Could not send the email. Please try again later.')
         setSent(true)
      } catch (err) {
         setError(err instanceof Error ? err.message : 'Could not send the email.')
      } finally {
         setPending(false)
      }
   }

   return (
      <Dialog title='Reset your password' description="We'll email you a link to choose a new one." onClose={onClose}>
         {sent ? (
            <>
               <p role='status' className='rounded-md bg-status-done px-3 py-2 text-sm text-status-done-foreground'>
                  If an account exists for that address, the link is on its way. It works for 30 minutes.
               </p>
               <Button onClick={onClose} className='justify-self-end' data-autofocus>
                  Done
               </Button>
            </>
         ) : (
            <form onSubmit={onSubmit} noValidate className='grid gap-4'>
               <div className='grid gap-1.5'>
                  <label htmlFor={id} className='text-sm font-medium'>
                     Email
                  </label>
                  <input
                     id={id}
                     name='email'
                     type='email'
                     autoComplete='email'
                     defaultValue={email}
                     data-autofocus
                     aria-invalid={error ? true : undefined}
                     className='h-10 rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm'
                  />
               </div>
               {error ? (
                  <p role='alert' className={errorClass}>
                     {error}
                  </p>
               ) : null}
               <div className='flex flex-col-reverse gap-2 sm:flex-row sm:justify-end'>
                  <Button type='button' variant='outline' onClick={onClose}>
                     Cancel
                  </Button>
                  <Button type='submit' disabled={pending}>
                     {pending ? 'Sending…' : 'Send link'}
                  </Button>
               </div>
            </form>
         )}
      </Dialog>
   )
}

type Props = { ssoEnabled: boolean; ssoError: string | null }

export default function LoginForm({ ssoEnabled, ssoError }: Props) {
   const router = useRouter()
   const { getUserInfo } = useUser()
   const emailRef = useRef<HTMLInputElement>(null)
   const [errors, setErrors] = useState<Errors>({})
   const [formError, setFormError] = useState<string | null>(null)
   const [pending, setPending] = useState(false)
   // Email typed so far, copied when the dialog opens (null: closed).
   const [forgotEmail, setForgotEmail] = useState<string | null>(null)

   const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      const form = new FormData(e.currentTarget)
      const result = loginSchema.safeParse({ email: form.get('email'), password: form.get('password') })
      setFormError(null)
      if (!result.success) {
         const f = result.error.flatten().fieldErrors
         setErrors({
            email: f.email && ['Enter a valid email address.'],
            password: f.password && ['Enter your password.'],
         })
         return
      }
      setErrors({})
      setPending(true)
      try {
         const res = await fetch('/api/v1/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(result.data),
         })
         if (!res.ok) {
            const data = await res.json().catch(() => ({}))
            setFormError(
               res.status === 429
                  ? 'Too many attempts. Please wait a few minutes and try again.'
                  : typeof data.error === 'string'
                    ? data.error
                    : 'Login failed. Please try again.'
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
      <>
         {ssoEnabled ? (
            <div className='mb-6 grid gap-6'>
               {ssoError ? (
                  <p role='alert' className={errorClass}>
                     {ssoError}
                  </p>
               ) : null}
               <Button asChild size='lg'>
                  {/* Not a <Link>: the route redirects to another site and must not be prefetched. */}
                  <a href='/api/v1/auth/oidc/login'>
                     <Fingerprint aria-hidden /> Log in with Pocket ID
                  </a>
               </Button>
               <p className='flex items-center gap-3 text-sm text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border'>
                  or with your password
               </p>
            </div>
         ) : null}
         <form onSubmit={onSubmit} noValidate className='grid gap-4'>
            {formError ? (
               <p role='alert' className={errorClass}>
                  {formError}
               </p>
            ) : null}
            <FormControl ref={emailRef} label='Email' type='email' name='email' autoComplete='email' errors={errors.email} autoFocus={!ssoEnabled} />
            <div className='grid gap-1.5'>
               <FormControl label='Password' type='password' name='password' autoComplete='current-password' errors={errors.password} />
               <button
                  type='button'
                  onClick={() => setForgotEmail(emailRef.current?.value ?? '')}
                  className='justify-self-start rounded-sm text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50'
               >
                  Forgot your password?
               </button>
            </div>
            <Button disabled={pending} type='submit' size='lg' variant={ssoEnabled ? 'outline' : 'default'} className='mt-2'>
               {pending ? 'Logging in…' : 'Log in'}
            </Button>
         </form>
         {forgotEmail !== null ? <ForgotPasswordDialog email={forgotEmail} onClose={() => setForgotEmail(null)} /> : null}
      </>
   )
}
