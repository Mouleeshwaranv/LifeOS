import { describe, expect, it } from 'vitest'

import {
  activeTaskStatuses,
  asTaskDifficulty,
  asTaskPriority,
  asTaskStatus,
  canCompleteTask,
  canReopenTask,
  canStartTask,
  isTaskOverdue,
  taskDifficultyLabels,
  taskPriorityLabels,
  taskStatusLabels,
} from './types'

const now = new Date('2026-12-10T12:00:00.000Z')

describe('task value mapping', () => {
  it('keeps known statuses and falls back safely', () => {
    expect(asTaskStatus('pending')).toBe('pending')
    expect(asTaskStatus('in_progress')).toBe('in_progress')
    expect(asTaskStatus('completed')).toBe('completed')
    expect(asTaskStatus('archived')).toBe('pending')
  })

  it('keeps known priorities and falls back to medium', () => {
    expect(asTaskPriority('low')).toBe('low')
    expect(asTaskPriority('high')).toBe('high')
    expect(asTaskPriority('urgent')).toBe('medium')
  })

  it('keeps known difficulties and falls back to medium', () => {
    expect(asTaskDifficulty('easy')).toBe('easy')
    expect(asTaskDifficulty('very_hard')).toBe('very_hard')
    expect(asTaskDifficulty('impossible')).toBe('medium')
  })

  it('exposes readable labels', () => {
    expect(taskStatusLabels.in_progress).toBe('In progress')
    expect(taskPriorityLabels.medium).toBe('Medium')
    expect(taskDifficultyLabels.very_hard).toBe('Very hard')
  })

  it('treats only pending and in-progress tasks as active', () => {
    expect(activeTaskStatuses).toEqual(['pending', 'in_progress'])
  })
})

describe('task status transitions', () => {
  it('only starts pending tasks', () => {
    expect(canStartTask('pending')).toBe(true)
    expect(canStartTask('in_progress')).toBe(false)
    expect(canStartTask('completed')).toBe(false)
  })

  it('completes pending or in-progress tasks', () => {
    expect(canCompleteTask('pending')).toBe(true)
    expect(canCompleteTask('in_progress')).toBe(true)
    expect(canCompleteTask('completed')).toBe(false)
  })

  it('only reopens completed tasks', () => {
    expect(canReopenTask('pending')).toBe(false)
    expect(canReopenTask('in_progress')).toBe(false)
    expect(canReopenTask('completed')).toBe(true)
  })
})

describe('isTaskOverdue', () => {
  it('flags an unfinished task whose due date has passed', () => {
    expect(
      isTaskOverdue({ status: 'pending', due_at: '2026-12-10T11:00:00.000Z' }, now),
    ).toBe(true)
    expect(
      isTaskOverdue({ status: 'in_progress', due_at: '2026-12-10T11:00:00.000Z' }, now),
    ).toBe(true)
  })

  it('never flags completed tasks', () => {
    expect(
      isTaskOverdue({ status: 'completed', due_at: '2026-12-10T11:00:00.000Z' }, now),
    ).toBe(false)
  })

  it('ignores tasks without a due date', () => {
    expect(isTaskOverdue({ status: 'pending', due_at: null }, now)).toBe(false)
  })

  it('does not flag future due dates', () => {
    expect(
      isTaskOverdue({ status: 'pending', due_at: '2026-12-10T13:00:00.000Z' }, now),
    ).toBe(false)
  })

  it('ignores malformed due dates instead of throwing', () => {
    expect(isTaskOverdue({ status: 'pending', due_at: 'not-a-date' }, now)).toBe(false)
  })
})
