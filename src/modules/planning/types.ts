import type { Tables } from '@/lib/supabase/types.gen'

export const planCadences = ['daily', 'weekly', 'monthly'] as const
export type PlanCadence = (typeof planCadences)[number]

export const planStatuses = ['planned', 'in_progress', 'completed', 'cancelled'] as const
export type PlanStatus = (typeof planStatuses)[number]

export const planPriorities = ['low', 'medium', 'high'] as const
export type PlanPriority = (typeof planPriorities)[number]

export const planItemKinds = ['task', 'activity'] as const
export type PlanItemKind = (typeof planItemKinds)[number]

export type PlanRow = Tables<'plans'>
export type PlanItemRow = Tables<'plan_items'>

export interface Plan {
  id: string
  user_id: string
  title: string
  description: string
  cadence: PlanCadence
  status: PlanStatus
  priority: PlanPriority
  starts_on: string
  due_on: string
  created_at: string
  updated_at: string
}

export interface PlanItem {
  id: string
  plan_id: string
  user_id: string
  title: string
  description: string
  kind: PlanItemKind
  status: PlanStatus
  priority: PlanPriority
  due_on: string | null
  position: number
  created_at: string
  updated_at: string
}

export interface PlanWithItems extends Plan {
  items: PlanItem[]
}

export const cadenceLabels: Record<PlanCadence, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
}

export const statusLabels: Record<PlanStatus, string> = {
  planned: 'Planned',
  in_progress: 'In progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export const priorityLabels: Record<PlanPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

export const itemKindLabels: Record<PlanItemKind, string> = {
  task: 'Task',
  activity: 'Activity',
}

export const activeStatuses: readonly PlanStatus[] = ['planned', 'in_progress']

export function asCadence(value: string): PlanCadence {
  return (planCadences as readonly string[]).includes(value) ? (value as PlanCadence) : 'weekly'
}

export function asStatus(value: string): PlanStatus {
  return (planStatuses as readonly string[]).includes(value) ? (value as PlanStatus) : 'planned'
}

export function asPriority(value: string): PlanPriority {
  return (planPriorities as readonly string[]).includes(value) ? (value as PlanPriority) : 'medium'
}

export function asItemKind(value: string): PlanItemKind {
  return (planItemKinds as readonly string[]).includes(value) ? (value as PlanItemKind) : 'task'
}
