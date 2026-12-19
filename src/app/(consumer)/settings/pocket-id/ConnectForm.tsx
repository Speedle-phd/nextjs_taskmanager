'use client'
import { useState } from 'react'
import { errorClass } from '@/components/app/fieldStyles'
import FormControl from '@/components/custom/FormControl'
import { Button } from '@/components/ui/button'

const ConnectForm = () => {
   const [fieldError, setFieldError] = useState<string | null>(null)
   const [formError, setFormError] = useState<string | null>(null)
   const [pending, setPending] = useState(false)

   const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      const currentPassword = new FormData(e.currentTarget).get('currentPassword')
      setFormError(null)
      if (!currentPassword) return setFieldError('Enter your current password.')
      setFieldError(null)
      setPending(true)
      try {
         const res = await fetch('/api/v1/auth/oidc/connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ currentPassword }),
         })
         const data = await res.json().catch(() => ({}))
         if (!res.ok || typeof data.url !== 'string') {
            setFormError(typeof data.error === 'string' ? data.error : 'Could not connect Pocket ID. Please try again.')
            setPending(false)
            return
         }
         // Stays pending: the browser leaves for Pocket ID.
         window.location.assign(data.url)
      } catch {
         setFormError('Could not reach the server. Check your connection and try again.')
         setPending(false)
      }
   }

   return (
      <form onSubmit={onSubmit} noValidate className='grid gap-5'>
         <div>
            <p className='font-medium'>Not connected</p>
            <p className='mt-1 text-sm text-muted-foreground'>
               Connect your Pocket ID account to log in to this account with it. Your name, email and tasks stay as they
               are.
            </p>
         </div>
         {formError ? (
            <p role='alert' className={errorClass}>
               {formError}
            </p>
         ) : null}
         <FormControl
            label='Current password'
            type='password'
            name='currentPassword'
            autoComplete='current-password'
            hint='To make sure it’s you.'
            errors={fieldError ? [fieldError] : undefined}
         />
         <Button type='submit' disabled={pending} className='justify-self-start'>
            {pending ? 'Opening Pocket ID…' : 'Connect Pocket ID'}
         </Button>
      </form>
   )
}

export default ConnectForm
