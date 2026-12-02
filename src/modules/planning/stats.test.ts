import { describe, expect, it } from 'vitest'

import {
  computePlanningSummary,
  emptyPlanningSummary,
  pickUpcomingPlans,
  progressForItems,
} from './stats'

const today = '2026-12-01'
const weekEnd = '2026-12-06'

describe('computePlanningSummary', () => {
  it('counts active plans, weekly deadlines and item progress', () => {
    const summary = computePlanningSummary(
      [
        {
          status: 'in_progress',
          starts_on: '2026-12-01',
          due_on: '2026-12-03',
          items: [
            { status: 'completed', due_on: '2026-12-02' },
            { status: 'planned', due_on: '2026-12-04' },
            { status: 'cancelled', due_on: '2026-12-01' },
          ],
        },
        {
          status: 'planned',
          starts_on: '2026-12-05',
          due_on: '2026-12-20',
          items: [{ status: 'planned', due_on: '2026-11-30' }],
        },
        {
          status: 'completed',
          starts_on: '2026-11-01',
          due_on: '2026-11-05',
          items: [{ status: 'completed', due_on: '2026-11-05' }],
        },
        {
          status: 'cancelled',
          starts_on: '2026-11-01',
          due_on: '2026-11-05',
          items: [{ status: 'planned', due_on: '2026-11-05' }],
        },
      ],
      today,
      weekEnd,
    )

    expect(summary.activePlans).toBe(2)
    expect(summary.dueThisWeek).toBe(1)
    expect(summary.totalItems).toBe(4)
    expect(summary.completedItems).toBe(2)
    expect(summary.overdueItems).toBe(1)
    expect(summary.completionRate).toBe(50)
  })

  it('returns zeros for an empty dataset', () => {
    expect(computePlanningSummary([], today, weekEnd)).toEqual(emptyPlanningSummary)
  })
})

describe('pickUpcomingPlans', () => {
  it('keeps active future plans sorted by deadline', () => {
    const plans = [
      { id: 'b', status: 'planned', due_on: '2026-12-10' },
      { id: 'a', status: 'in_progress', due_on: '2026-12-03' },
      { id: 'past', status: 'planned', due_on: '2026-11-20' },
      { id: 'done', status: 'completed', due_on: '2026-12-04' },
    ]

    expect(pickUpcomingPlans(plans, today)).toEqual([
      { id: 'a', status: 'in_progress', due_on: '2026-12-03' },
      { id: 'b', status: 'planned', due_on: '2026-12-10' },
    ])
  })

  it('respects the limit', () => {
    const plans = Array.from({ length: 5 }, (_, index) => ({
      id: String(index),
      status: 'planned',
      due_on: `2026-12-0${index + 1}`,
    }))

    expect(pickUpcomingPlans(plans, today, 2)).toHaveLength(2)
  })
})

describe('progressForItems', () => {
  it('ignores cancelled items and rounds the percentage', () => {
    expect(
      progressForItems([
        { status: 'completed' },
        { status: 'completed' },
        { status: 'planned' },
        { status: 'cancelled' },
      ]),
    ).toEqual({ completed: 2, total: 3, percent: 67 })
  })

  it('handles an empty list', () => {
    expect(progressForItems([])).toEqual({ completed: 0, total: 0, percent: 0 })
  })
})
