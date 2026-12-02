import { describe, expect, it } from 'vitest'

import { getFieldErrors, planInputSchema, planItemInputSchema } from './schemas'

const validPlan = {
  title: '  Deep work week  ',
  description: 'Protect the mornings.',
  cadence: 'weekly' as const,
  status: 'planned' as const,
  priority: 'high' as const,
  starts_on: '2026-12-01',
  due_on: '2026-12-07',
}

describe('planInputSchema', () => {
  it('trims and accepts a valid plan', () => {
    const parsed = planInputSchema.parse(validPlan)
    expect(parsed.title).toBe('Deep work week')
  })

  it('requires a title', () => {
    const result = planInputSchema.safeParse({ ...validPlan, title: '   ' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(getFieldErrors(result.error).title).toBe('Give the plan a title.')
    }
  })

  it('rejects a deadline before the start date', () => {
    const result = planInputSchema.safeParse({ ...validPlan, due_on: '2026-11-30' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(getFieldErrors(result.error).due_on).toBe(
        'The deadline must be on or after the start date.',
      )
    }
  })

  it('rejects invalid cadence and status values', () => {
    expect(planInputSchema.safeParse({ ...validPlan, cadence: 'yearly' }).success).toBe(false)
    expect(planInputSchema.safeParse({ ...validPlan, status: 'archived' }).success).toBe(false)
  })
})

describe('planItemInputSchema', () => {
  const validItem = {
    title: 'Draft outline',
    description: '',
    kind: 'task' as const,
    status: 'planned' as const,
    priority: 'medium' as const,
    due_on: '',
  }

  it('turns an empty due date into null', () => {
    expect(planItemInputSchema.parse(validItem).due_on).toBeNull()
  })

  it('keeps a real due date', () => {
    expect(planItemInputSchema.parse({ ...validItem, due_on: '2026-12-03' }).due_on).toBe(
      '2026-12-03',
    )
  })

  it('rejects a malformed due date', () => {
    expect(planItemInputSchema.safeParse({ ...validItem, due_on: '03/12/2026' }).success).toBe(
      false,
    )
  })
})
