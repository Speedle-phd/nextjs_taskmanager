import { z } from 'zod'

export type T_errors = {
   email?: string[]
   password?: string[]
   confirmPassword?: string[]
   refineError?: string[]
}

export const loginSchema = z.object({
   email: z.string().trim().email().max(254),
   password: z.string().min(1).max(256),
})

export type FormState =
   | {
        errors?: {
           name?: string[]
           email?: string[]
           password?: string[]
           confirmPassword?: string[]
        }
        message?: string
     }
   | undefined

// Shared by signup, password reset and password change (client and server).
export const passwordSchema = z
   .string()
   .min(8, { message: 'Be at least 8 characters long' })
   .max(72, { message: 'Be at most 72 characters long' }) // bcrypt ignores everything after 72 bytes
   .regex(/[a-zA-Z]/, { message: 'Contain at least one letter' })
   .regex(/[0-9]/, { message: 'Contain at least one number' })
   .regex(/[^a-zA-Z0-9]/, {
      message: 'Contain at least one special character',
   })

export const signupSchema = z
   .object({
      email: z.string().trim().email().max(254),
      password: passwordSchema,
      confirmPassword: z.string(),
   })
   .refine((data) => data.password === data.confirmPassword, {
      message: 'The passwords do not match.',
      path: ['confirmPassword'],
   })

export const resetRequestSchema = z.object({ email: z.string().trim().email().max(254) })
export const resetPasswordSchema = z.object({ token: z.string().min(1).max(2000), password: passwordSchema })
export const changePasswordSchema = z.object({
   currentPassword: z.string().min(1, 'Current password is required').max(256),
   password: passwordSchema,
})
export const connectPocketIdSchema = changePasswordSchema.pick({ currentPassword: true })
