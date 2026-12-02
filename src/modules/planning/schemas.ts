import { z } from 'zod'

import { planCadences, planItemKinds, planPriorities, planStatuses } from './types'

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date.')

const optionalIsoDate = z
  .string()
  .trim()
  .refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value), 'Use a valid date.')
  .transform((value) => (value === '' ? null : value))

export const planInputSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Give the plan a title.')
      .max(120, 'Keep the title under 120 characters.'),
    description: z.string().trim().max(2000, 'Keep the description under 2000 characters.'),
    cadence: z.enum(planCadences),
    status: z.enum(planStatuses),
    priority: z.enum(planPriorities),
    starts_on: isoDate,
    due_on: isoDate,
  })
  .refine((value) => value.due_on >= value.starts_on, {
    message: 'The deadline must be on or after the start date.',
    path: ['due_on'],
  })

export const planItemInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Give the activity a title.')
    .max(160, 'Keep the title under 160 characters.'),
  description: z.string().trim().max(1000, 'Keep the description under 1000 characters.'),
  kind: z.enum(planItemKinds),
  status: z.enum(planStatuses),
  priority: z.enum(planPriorities),
  due_on: optionalIsoDate,
})

export type PlanInput = z.infer<typeof planInputSchema>
export type PlanItemInput = z.infer<typeof planItemInputSchema>
export type PlanItemPatch = Partial<PlanItemInput>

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
