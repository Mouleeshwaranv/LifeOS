import { describe, expect, it } from 'vitest'

import {
  createTaskSchema,
  getFieldErrors,
  taskFiltersSchema,
  updateTaskSchema,
} from './schemas'

const validTask = {
  title: '  Ship the foundation  ',
  description: '  Wire the domain layer.  ',
  priority: 'high' as const,
  difficulty: 'hard' as const,
  due_at: '2026-12-10T17:00:00.000Z',
  remind_at: '2026-12-10T16:00:00.000Z',
}

describe('createTaskSchema', () => {
  it('trims text and accepts a valid task', () => {
    const parsed = createTaskSchema.parse(validTask)

    expect(parsed.title).toBe('Ship the foundation')
    expect(parsed.description).toBe('Wire the domain layer.')
    expect(parsed.priority).toBe('high')
    expect(parsed.difficulty).toBe('hard')
  })

  it('applies defaults when optional fields are omitted', () => {
    const parsed = createTaskSchema.parse({ title: 'Quick task' })

    expect(parsed.description).toBe('')
    expect(parsed.priority).toBe('medium')
    expect(parsed.difficulty).toBe('medium')
    expect(parsed.due_at).toBeNull()
    expect(parsed.remind_at).toBeNull()
  })

  it('requires a non-empty title', () => {
    const result = createTaskSchema.safeParse({ ...validTask, title: '   ' })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(getFieldErrors(result.error).title).toBe('Give the task a title.')
    }
  })

  it('rejects a title longer than 160 characters', () => {
    const result = createTaskSchema.safeParse({ ...validTask, title: 'a'.repeat(161) })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(getFieldErrors(result.error).title).toBe('Keep the title under 160 characters.')
    }
  })

  it('rejects a description longer than 2000 characters', () => {
    const result = createTaskSchema.safeParse({
      ...validTask,
      description: 'a'.repeat(2001),
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(getFieldErrors(result.error).description).toBe(
        'Keep the description under 2000 characters.',
      )
    }
  })

  it('rejects unknown priority and difficulty values', () => {
    expect(createTaskSchema.safeParse({ ...validTask, priority: 'urgent' }).success).toBe(false)
    expect(createTaskSchema.safeParse({ ...validTask, difficulty: 'impossible' }).success).toBe(
      false,
    )
  })

  it('turns an empty date into null', () => {
    const parsed = createTaskSchema.parse({
      ...validTask,
      due_at: '',
      remind_at: '',
    })

    expect(parsed.due_at).toBeNull()
    expect(parsed.remind_at).toBeNull()
  })

  it('rejects a malformed date', () => {
    const result = createTaskSchema.safeParse({ ...validTask, due_at: '12/10/2026' })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(getFieldErrors(result.error).due_at).toBe('Use a valid date and time.')
    }
  })

  it('rejects a reminder later than the due date', () => {
    const result = createTaskSchema.safeParse({
      ...validTask,
      due_at: '2026-12-10T10:00:00.000Z',
      remind_at: '2026-12-10T11:00:00.000Z',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(getFieldErrors(result.error).remind_at).toBe(
        'The reminder cannot be later than the due date.',
      )
    }
  })

  it('allows a reminder at the same time as the due date', () => {
    expect(
      createTaskSchema.safeParse({
        ...validTask,
        due_at: '2026-12-10T10:00:00.000Z',
        remind_at: '2026-12-10T10:00:00.000Z',
      }).success,
    ).toBe(true)
  })

  it('allows a reminder without a due date', () => {
    expect(
      createTaskSchema.safeParse({
        ...validTask,
        due_at: null,
        remind_at: '2026-12-10T10:00:00.000Z',
      }).success,
    ).toBe(true)
  })
})

describe('updateTaskSchema', () => {
  it('accepts a partial update and trims text', () => {
    const parsed = updateTaskSchema.parse({ title: '  New title  ' })

    expect(parsed).toEqual({ title: 'New title' })
  })

  it('rejects an empty title when one is provided', () => {
    const result = updateTaskSchema.safeParse({ title: '   ' })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(getFieldErrors(result.error).title).toBe('Give the task a title.')
    }
  })

  it('rejects a reminder later than the due date when both are provided', () => {
    const result = updateTaskSchema.safeParse({
      due_at: '2026-12-10T10:00:00.000Z',
      remind_at: '2026-12-10T12:00:00.000Z',
    })

    expect(result.success).toBe(false)
    if (!result.success) {
      expect(getFieldErrors(result.error).remind_at).toBe(
        'The reminder cannot be later than the due date.',
      )
    }
  })

  it('strips fields that clients must never update', () => {
    const parsed = updateTaskSchema.parse({
      title: 'Safe title',
      status: 'completed',
      completed_at: '2026-12-10T10:00:00.000Z',
      xp_awarded: 100,
    } as never)

    expect(parsed).toEqual({ title: 'Safe title' })
  })
})

describe('taskFiltersSchema', () => {
  it('accepts a status filter, including all', () => {
    expect(taskFiltersSchema.parse({ status: 'in_progress' }).status).toBe('in_progress')
    expect(taskFiltersSchema.parse({ status: 'all' }).status).toBe('all')
  })

  it('trims search text', () => {
    expect(taskFiltersSchema.parse({ search: '  report  ' }).search).toBe('report')
  })

  it('rejects unknown statuses', () => {
    expect(taskFiltersSchema.safeParse({ status: 'archived' }).success).toBe(false)
  })
})
