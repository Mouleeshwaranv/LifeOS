import {
  isTaskOverdue,
  type Task,
  type TaskDifficulty,
  type TaskFilters,
  type TaskPriority,
  type TaskStatus,
} from './types'

type BadgeVariant = 'default' | 'purple' | 'cyan' | 'success' | 'warning' | 'danger' | 'outline'

export const taskStatusBadgeVariant: Record<TaskStatus, BadgeVariant> = {
  pending: 'purple',
  in_progress: 'cyan',
  completed: 'success',
}

export const taskPriorityBadgeVariant: Record<TaskPriority, BadgeVariant> = {
  low: 'default',
  medium: 'warning',
  high: 'danger',
}

export const taskDifficultyBadgeVariant: Record<TaskDifficulty, BadgeVariant> = {
  easy: 'outline',
  medium: 'cyan',
  hard: 'purple',
  very_hard: 'warning',
}

export const taskPriorityDotClass: Record<TaskPriority, string> = {
  low: 'bg-faint',
  medium: 'bg-warning',
  high: 'bg-danger',
}

export type TaskSort = 'due_asc' | 'due_desc' | 'created_desc' | 'created_asc'

export const taskSortOptions: { value: TaskSort; label: string }[] = [
  { value: 'due_asc', label: 'Due date · soonest' },
  { value: 'due_desc', label: 'Due date · latest' },
  { value: 'created_desc', label: 'Newest created' },
  { value: 'created_asc', label: 'Oldest created' },
]

export interface TaskSummary {
  total: number
  pending: number
  in_progress: number
  completed: number
  xpEarned: number
  overdue: number
}

export const emptyTaskSummary: TaskSummary = {
  total: 0,
  pending: 0,
  in_progress: 0,
  completed: 0,
  xpEarned: 0,
  overdue: 0,
}

export function summarizeTasks(tasks: readonly Task[], now: Date = new Date()): TaskSummary {
  const summary: TaskSummary = { ...emptyTaskSummary, total: tasks.length }

  for (const task of tasks) {
    if (task.status === 'pending') summary.pending += 1
    if (task.status === 'in_progress') summary.in_progress += 1
    if (task.status === 'completed') summary.completed += 1

    // Reopening a task preserves its reward snapshot, so this stays the real
    // lifetime XP earned from tasks rather than only currently completed ones.
    summary.xpEarned += task.xp_awarded

    if (isTaskOverdue(task, now)) summary.overdue += 1
  }

  return summary
}

export function hasActiveTaskFilters(filters: TaskFilters): boolean {
  return Boolean(
    (filters.status && filters.status !== 'all') ||
      filters.priority ||
      filters.difficulty ||
      filters.search?.trim(),
  )
}

export function filterTasks(tasks: readonly Task[], filters: TaskFilters): Task[] {
  const search = filters.search?.trim().toLowerCase() ?? ''

  return tasks.filter((task) => {
    if (filters.status && filters.status !== 'all' && task.status !== filters.status) return false
    if (filters.priority && task.priority !== filters.priority) return false
    if (filters.difficulty && task.difficulty !== filters.difficulty) return false
    if (search && !task.title.toLowerCase().includes(search)) return false
    return true
  })
}

function dueTime(task: Task): number | null {
  if (!task.due_at) return null

  const time = Date.parse(task.due_at)
  return Number.isNaN(time) ? null : time
}

function createdTime(task: Task): number {
  const time = Date.parse(task.created_at)
  return Number.isNaN(time) ? 0 : time
}

export function sortTasks(tasks: readonly Task[], sort: TaskSort): Task[] {
  const sorted = [...tasks]

  sorted.sort((a, b) => {
    if (sort === 'created_desc') return createdTime(b) - createdTime(a)
    if (sort === 'created_asc') return createdTime(a) - createdTime(b)

    const aDue = dueTime(a)
    const bDue = dueTime(b)

    if (aDue === null && bDue === null) return createdTime(b) - createdTime(a)
    if (aDue === null) return 1
    if (bDue === null) return -1
    if (aDue !== bDue) return sort === 'due_asc' ? aDue - bDue : bDue - aDue

    return createdTime(b) - createdTime(a)
  })

  return sorted
}

const dueDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

export function formatTaskDueDate(iso: string | null): string {
  if (!iso) return 'No due date'

  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'No due date'

  return dueDateFormatter.format(date)
}

function pad(value: number): string {
  return value.toString().padStart(2, '0')
}

/** Converts a database timestamp to the local calendar date a date input needs. */
export function toLocalDate(iso: string | null): string {
  if (!iso) return ''

  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Converts a database timestamp to the local time a time input needs. */
export function toLocalTime(iso: string | null): string {
  if (!iso) return ''

  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''

  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Combines separate local date and time fields into a value Zod can parse. */
export function joinLocalDateTime(date: string, time: string): string | null {
  const localDate = date.trim()
  const localTime = time.trim()

  if (!localDate || !localTime) return null

  return `${localDate}T${localTime}`
}
