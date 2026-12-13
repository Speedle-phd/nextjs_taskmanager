import {z} from 'zod'

// Same values as the pgEnums in src/drizzle/schema/task.ts.
const taskPriorities = ['LOW', 'MEDIUM', 'HIGH'] as const
const taskStatuses = ['PENDING', 'IN_PROGRESS', 'COMPLETED'] as const

// ---- Server-side request bodies (JSON: dates arrive as strings) ----

const priority = z
   .string()
   .transform((v) => v.toUpperCase())
   .pipe(z.enum(taskPriorities))
const dueDate = z
   .union([z.string(), z.null()])
   .refine((v) => v === null || !Number.isNaN(new Date(v).getTime()), 'Invalid due date format')
   .transform((v) => (v === null ? null : new Date(v)))

export const taskCreateSchema = z.object({
   title: z.string().trim().min(1, 'Title is required').max(200),
   description: z.string().trim().max(5000).optional().nullable(),
   dueDate: dueDate.optional(),
   priority: priority.optional(),
})

export const teamTaskCreateSchema = taskCreateSchema.extend({ teamId: z.string().uuid('Invalid team id') })

/** Fields a task edit may change; team, owner and assignees have their own endpoints. */
export const taskUpdateSchema = z
   .object({
      id: z.string().uuid('Invalid task id'),
      title: z.string().trim().min(1).max(200).optional(),
      description: z.string().trim().max(5000).optional(),
      status: z.enum(taskStatuses).optional(),
      priority: priority.optional(),
      dueDate: dueDate.optional(),
      order: z.union([z.string(), z.number()]).transform(String).optional(),
   })
   .strict()
