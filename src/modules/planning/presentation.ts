import type { PlanCadence, PlanStatus } from './types'

type BadgeVariant = 'default' | 'purple' | 'cyan' | 'success' | 'warning' | 'danger' | 'outline'

export const statusBadgeVariant: Record<PlanStatus, BadgeVariant> = {
  planned: 'purple',
  in_progress: 'cyan',
  completed: 'success',
  cancelled: 'default',
}

export const cadenceBadgeVariant: Record<PlanCadence, BadgeVariant> = {
  daily: 'cyan',
  weekly: 'purple',
  monthly: 'outline',
}

export const priorityDotClass = {
  low: 'bg-faint',
  medium: 'bg-warning',
  high: 'bg-danger',
} as const
