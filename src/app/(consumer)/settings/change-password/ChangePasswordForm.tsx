'use client'

import {
   Form,
   FormControl,
   FormDescription,
   FormField,
   FormItem,
   FormLabel,
   FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { zodResolver } from '@hookform/resolvers/zod'
import React from 'react'
import { Button } from '@/components/ui/button'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { toast } from 'react-toastify'
import { useLoader } from '@/app/context/LoadingContext'
import { cn } from '@/lib/utils'
import { Check, Circle } from 'lucide-react'

const formSchema = z
   .object({
      currentPassword: z.string().min(1, { message: 'Please enter your current password' }),
      password: z
         .string()
         .min(8, { message: 'Be at least 8 characters long' })
         .regex(/[a-zA-Z]/, { message: 'Contain at least one letter.' })
         .regex(/[0-9]/, { message: 'Contain at least one number.' })
         .regex(/[^a-zA-Z0-9]/, {
            message: 'Contain at least one special character.',
         })
         .trim(),
         confirmPassword: z.string().trim(),
      })
      .refine((data) => data.password === data.confirmPassword, {
         message: 'Passwords do not match',
         path: ['confirmPassword'],
         
      })

   

const ChangePasswordForm = () => {

   const [hasNumber, setHasNumber] = React.useState(false)
   const [hasLetter, setHasLetter] = React.useState(false)
   const [hasSpecialChar, setHasSpecialChar] = React.useState(false)
   const [isValidLength, setIsValidLength] = React.useState(false)

   const {showLoader, hideLoader} = useLoader()
   const form = useForm<z.infer<typeof formSchema>>({
      resolver: zodResolver(formSchema),
      defaultValues: {
         currentPassword: '',
         password: '',
         confirmPassword: '',
      },
   })

   const onSubmit = async(data: z.infer<typeof formSchema>) => {
      // Handle password reset logic here
      //API call to reset password can be made here
      try {
         showLoader()
         const response = await fetch('/api/v1/auth/change-password', {
            method: 'PATCH',
            headers: {
               'Content-Type': 'application/json',
            },
            body: JSON.stringify({
               currentPassword: data.currentPassword,
               password: data.password,
            }),
         })

         if (!response.ok) {
            const { error } = await response.json().catch(() => ({}))
            throw new Error(error ?? 'Failed to change password. Please try again.')
         }
         toast.success("Password changed successfully.")
      } catch (error) {
         console.error('Error changing password:', error)
         toast.error(error instanceof Error ? error.message : 'Failed to change password. Please try again.')
      } finally {
         hideLoader()
         form.reset() // Reset the form after successful submission
      }
   }


   const handleOnChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const {value} = e.target
      setHasNumber(/\d/.test(value))
      setHasLetter(/[a-zA-Z]/.test(value))
      setHasSpecialChar(/[^a-zA-Z0-9]/.test(value))
      setIsValidLength(value.length >= 8)
   }

   return (
      <>
         <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className='grid gap-5'>
               <FormField
                  control={form.control}
                  name='currentPassword'
                  render={({ field }) => (
                     <FormItem>
                        <FormLabel>Current password</FormLabel>
                        <FormControl>
                           <Input type='password' autoComplete='current-password' {...field} />
                        </FormControl>
                        <FormMessage />
                     </FormItem>
                  )}
               />
               <FormField
                  control={form.control}
                  name='password'
                  render={({ field }) => (
                     <FormItem>
                        <FormLabel>New password</FormLabel>
                        <FormControl>
                           <Input
                              type='password'
                              autoComplete='new-password'
                              {...field}
                              onChangeCapture={handleOnChange}
                              
                           />
                        </FormControl>
                        <FormDescription asChild>
                           <ul className='grid gap-1'>
                              {[
                                 [isValidLength, 'At least 8 characters'],
                                 [hasLetter, 'A letter'],
                                 [hasNumber, 'A number'],
                                 [hasSpecialChar, 'A special character'],
                              ].map(([met, text]) => (
                                 <li key={String(text)} className={cn('flex items-center gap-2', met && 'text-foreground')}>
                                    {met ? <Check aria-hidden className='size-4 text-success' /> : <Circle aria-hidden className='size-4' />}
                                    {text}
                                    <span className='sr-only'>{met ? '(done)' : '(missing)'}</span>
                                 </li>
                              ))}
                           </ul>
                        </FormDescription>
                        <FormMessage />
                     </FormItem>
                  )}
               />
               <FormField
                  control={form.control}
                  name='confirmPassword'
                  render={({ field }) => (
                     <FormItem>
                        <FormLabel>Repeat new password</FormLabel>
                        <FormControl>
                           <Input type='password' autoComplete='new-password' {...field} />
                        </FormControl>
                        <FormMessage />
                     </FormItem>
                  )}
               />
               <Button type='submit' className='justify-self-start'>
                  Change password
               </Button>
            </form>
         </Form>
      </>
   )
}

export default ChangePasswordForm
