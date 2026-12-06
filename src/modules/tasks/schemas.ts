import { z } from 'zod'

import {
  taskDifficulties,
  taskPriorities,
  taskStatuses,
  type CreateTaskInput,
  type TaskFilters,
  type UpdateTaskInput,
} from './types'

const isoDateTimePattern =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/

function isValidDateTime(value: string): boolean {
  return isoDateTimePattern.test(value) && !Number.isNaN(Date.parse(value))
}

const optionalDateTime = z
  .string()
  .trim()
  .nullable()
  .refine((value) => value === null || value === '' || isValidDateTime(value), {
    message: 'Use a valid date and time.',
  })
  .transform((value) => (value === null || value === '' ? null : new Date(value).toISOString()))

const reminderOrderMessage = 'The reminder cannot be later than the due date.'

function hasInvalidReminderOrder(value: {
  due_at?: string | null
  remind_at?: string | null
}): boolean {
  if (value.due_at == null || value.remind_at == null) return false

  return Date.parse(value.remind_at) > Date.parse(value.due_at)
}

export const taskStatusSchema = z.enum(taskStatuses)
export const taskPrioritySchema = z.enum(taskPriorities)
export const taskDifficultySchema = z.enum(taskDifficulties)

export const createTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Give the task a title.')
      .max(160, 'Keep the title under 160 characters.'),
    description: z
      .string()
      .trim()
      .max(2000, 'Keep the description under 2000 characters.')
      .default(''),
    priority: z.enum(taskPriorities).default('medium'),
    difficulty: z.enum(taskDifficulties).default('medium'),
    due_at: optionalDateTime.default(null),
    remind_at: optionalDateTime.default(null),
  })
  .refine((value) => !hasInvalidReminderOrder(value), {
    message: reminderOrderMessage,
    path: ['remind_at'],
  }) satisfies z.ZodType<CreateTaskInput>

export const updateTaskSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Give the task a title.')
      .max(160, 'Keep the title under 160 characters.')
      .optional(),
    description: z
      .string()
      .trim()
      .max(2000, 'Keep the description under 2000 characters.')
      .optional(),
    priority: z.enum(taskPriorities).optional(),
    difficulty: z.enum(taskDifficulties).optional(),
    due_at: optionalDateTime.optional(),
    remind_at: optionalDateTime.optional(),
  })
  .refine((value) => !hasInvalidReminderOrder(value), {
    message: reminderOrderMessage,
    path: ['remind_at'],
  }) satisfies z.ZodType<UpdateTaskInput>

export const taskFiltersSchema = z.object({
  status: z.union([z.enum(taskStatuses), z.literal('all')]).optional(),
  priority: z.enum(taskPriorities).optional(),
  difficulty: z.enum(taskDifficulties).optional(),
  search: z.string().trim().max(160, 'Keep the search under 160 characters.').optional(),
}) satisfies z.ZodType<TaskFilters>

export type CreateTaskFormInput = z.input<typeof createTaskSchema>
export type UpdateTaskFormInput = z.input<typeof updateTaskSchema>

/**
 * Maps Zod issues to the first message per field so forms can render inline
 * errors without depending on Zod's internal error shape.
 */
export function getFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {}

  for (const issue of error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string' && !errors[key]) {
      errors[key] = issue.message
    }
  }

  return errors
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Please try again.'
}
