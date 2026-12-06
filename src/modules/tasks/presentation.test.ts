import { describe, expect, it } from 'vitest'

import {
  emptyTaskSummary,
  filterTasks,
  formatTaskDueDate,
  hasActiveTaskFilters,
  joinLocalDateTime,
  sortTasks,
  summarizeTasks,
  toLocalDate,
  toLocalTime,
} from './presentation'
import type { Task } from './types'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    user_id: 'user-1',
    title: 'Ship tasks',
    description: 'Build the dashboard.',
    priority: 'medium',
    difficulty: 'medium',
    status: 'pending',
    due_at: '2026-12-20T10:00:00.000Z',
    remind_at: null,
    completed_at: null,
    xp_awarded: 0,
    created_at: '2026-12-01T08:00:00.000Z',
    updated_at: '2026-12-01T08:00:00.000Z',
    ...overrides,
  }
}

describe('summarizeTasks', () => {
  it('counts statuses and lifetime XP', () => {
    const summary = summarizeTasks([
      makeTask({ id: 'pending', status: 'pending' }),
      makeTask({ id: 'active', status: 'in_progress', xp_awarded: 50 }),
      makeTask({ id: 'done', status: 'completed', xp_awarded: 25 }),
      makeTask({ id: 'reopened', status: 'pending', xp_awarded: 10 }),
    ])

    expect(summary).toMatchObject({
      total: 4,
      pending: 2,
      in_progress: 1,
      completed: 1,
      xpEarned: 85,
    })
  })

  it('counts overdue unfinished tasks only', () => {
    const now = new Date('2026-12-10T12:00:00.000Z')
    const summary = summarizeTasks(
      [
        makeTask({ id: 'late', status: 'pending', due_at: '2026-12-10T11:00:00.000Z' }),
        makeTask({ id: 'done', status: 'completed', due_at: '2026-12-10T11:00:00.000Z' }),
        makeTask({ id: 'future', status: 'in_progress', due_at: '2026-12-11T11:00:00.000Z' }),
      ],
      now,
    )

    expect(summary.overdue).toBe(1)
  })

  it('starts from zero', () => {
    expect(summarizeTasks([])).toEqual(emptyTaskSummary)
  })
})

describe('filterTasks', () => {
  const tasks = [
    makeTask({ id: 'one', title: 'Ship dashboard', status: 'pending', priority: 'high' }),
    makeTask({
      id: 'two',
      title: 'Write report',
      status: 'completed',
      difficulty: 'easy',
      priority: 'low',
    }),
    makeTask({ id: 'three', title: 'Review report', status: 'in_progress', difficulty: 'hard' }),
  ]

  it('filters by status, priority and difficulty together', () => {
    expect(filterTasks(tasks, { status: 'completed' }).map((task) => task.id)).toEqual(['two'])
    expect(filterTasks(tasks, { priority: 'high' }).map((task) => task.id)).toEqual(['one'])
    expect(filterTasks(tasks, { difficulty: 'hard' }).map((task) => task.id)).toEqual(['three'])
    expect(
      filterTasks(tasks, { status: 'in_progress', priority: 'medium', difficulty: 'hard' }).map(
        (task) => task.id,
      ),
    ).toEqual(['three'])
  })

  it('searches titles case-insensitively and trims the query', () => {
    expect(filterTasks(tasks, { search: '  REPORT ' }).map((task) => task.id)).toEqual([
      'two',
      'three',
    ])
  })

  it('treats the all status as no filter', () => {
    expect(filterTasks(tasks, { status: 'all' })).toHaveLength(3)
  })

  it('combines the all status with another filter', () => {
    expect(filterTasks(tasks, { status: 'all', priority: 'high' }).map((task) => task.id)).toEqual([
      'one',
    ])
  })

  it('matches search case-insensitively alongside another filter', () => {
    expect(
      filterTasks(tasks, { search: 'REPORT', status: 'completed' }).map((task) => task.id),
    ).toEqual(['two'])
  })
})

describe('sortTasks', () => {
  const tasks = [
    makeTask({ id: 'no-due', due_at: null, created_at: '2026-12-01T08:00:00.000Z' }),
    makeTask({
      id: 'later',
      due_at: '2026-12-20T08:00:00.000Z',
      created_at: '2026-12-02T08:00:00.000Z',
    }),
    makeTask({
      id: 'sooner',
      due_at: '2026-12-10T08:00:00.000Z',
      created_at: '2026-12-03T08:00:00.000Z',
    }),
  ]

  it('sorts by due date with missing dates last', () => {
    expect(sortTasks(tasks, 'due_asc').map((task) => task.id)).toEqual([
      'sooner',
      'later',
      'no-due',
    ])
    expect(sortTasks(tasks, 'due_desc').map((task) => task.id)).toEqual([
      'later',
      'sooner',
      'no-due',
    ])
  })

  it('sorts by creation date', () => {
    expect(sortTasks(tasks, 'created_desc').map((task) => task.id)).toEqual([
      'sooner',
      'later',
      'no-due',
    ])
    expect(sortTasks(tasks, 'created_asc').map((task) => task.id)).toEqual([
      'no-due',
      'later',
      'sooner',
    ])
  })
})

describe('filter helpers', () => {
  it('detects active filters', () => {
    expect(hasActiveTaskFilters({})).toBe(false)
    expect(hasActiveTaskFilters({ status: 'all', search: '   ' })).toBe(false)
    expect(hasActiveTaskFilters({ search: 'ship' })).toBe(true)
    expect(hasActiveTaskFilters({ priority: 'high' })).toBe(true)
  })
})

describe('date helpers', () => {
  it('formats a due date', () => {
    expect(formatTaskDueDate('2026-12-20T10:00:00.000Z')).not.toBe('No due date')
    expect(formatTaskDueDate(null)).toBe('No due date')
    expect(formatTaskDueDate('not-a-date')).toBe('No due date')
  })

  it('converts timestamps to separate local date and time input values', () => {
    const local = new Date(2026, 11, 10, 15, 30)

    expect(toLocalDate(local.toISOString())).toBe('2026-12-10')
    expect(toLocalTime(local.toISOString())).toBe('15:30')
    expect(toLocalDate(null)).toBe('')
    expect(toLocalTime('not-a-date')).toBe('')
  })

  it('joins local date and time fields for validation', () => {
    expect(joinLocalDateTime('2026-12-10', '15:30')).toBe('2026-12-10T15:30')
    expect(joinLocalDateTime('', '15:30')).toBeNull()
    expect(joinLocalDateTime('2026-12-10', '')).toBeNull()
  })
})
