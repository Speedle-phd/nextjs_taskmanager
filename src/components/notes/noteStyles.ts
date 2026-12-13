import type { TaskPriority } from '@/features/tasks/model'

export const NOTE_CLASS: Record<TaskPriority, string> = {
   LOW: 'bg-note-low',
   MEDIUM: 'bg-note-medium',
   HIGH: 'bg-note-high',
}
