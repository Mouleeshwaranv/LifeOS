import type { PlanStatus } from './types'

export interface SummaryPlanItem {
  status: string
  due_on: string | null
}

export interface SummaryPlan {
  status: string
  starts_on: string
  due_on: string
  items: SummaryPlanItem[]
}

export interface PlanningSummary {
  activePlans: number
  dueThisWeek: number
  completedItems: number
  totalItems: number
  completionRate: number
  overdueItems: number
}

export const emptyPlanningSummary: PlanningSummary = {
  activePlans: 0,
  dueThisWeek: 0,
  completedItems: 0,
  totalItems: 0,
  completionRate: 0,
  overdueItems: 0,
}

function isActive(status: string): boolean {
  return status === 'planned' || status === 'in_progress'
}

/**
 * Aggregates raw plan rows into dashboard numbers. Cancelled plans and
 * activities are excluded from progress so they cannot dilute completion rate.
 */
export function computePlanningSummary(
  plans: readonly SummaryPlan[],
  today: string,
  weekEnd: string,
): PlanningSummary {
  const summary: PlanningSummary = { ...emptyPlanningSummary }

  for (const plan of plans) {
    if (plan.status === 'cancelled') continue

    if (isActive(plan.status)) {
      summary.activePlans += 1

      if (plan.due_on >= today && plan.due_on <= weekEnd) {
        summary.dueThisWeek += 1
      }
    }

    for (const item of plan.items) {
      if (item.status === 'cancelled') continue

      summary.totalItems += 1
      if (item.status === 'completed') {
        summary.completedItems += 1
      } else if (item.due_on && item.due_on < today) {
        summary.overdueItems += 1
      }
    }
  }

  summary.completionRate =
    summary.totalItems === 0 ? 0 : Math.round((summary.completedItems / summary.totalItems) * 100)

  return summary
}

export interface UpcomingPlanLike {
  status: string
  due_on: string
}

/** Active plans with a deadline on or after today, soonest first. */
export function pickUpcomingPlans<T extends UpcomingPlanLike>(
  plans: readonly T[],
  today: string,
  limit = 3,
): T[] {
  return plans
    .filter((plan) => isActive(plan.status) && plan.due_on >= today)
    .sort((a, b) => a.due_on.localeCompare(b.due_on))
    .slice(0, limit)
}

export function progressForItems(items: readonly { status: string }[]): {
  completed: number
  total: number
  percent: number
} {
  const relevant = items.filter((item) => item.status !== 'cancelled')
  const completed = relevant.filter((item) => item.status === 'completed').length

  return {
    completed,
    total: relevant.length,
    percent: relevant.length === 0 ? 0 : Math.round((completed / relevant.length) * 100),
  }
}

export function isPlanStatus(value: string): value is PlanStatus {
  return (
    value === 'planned' || value === 'in_progress' || value === 'completed' || value === 'cancelled'
  )
}
