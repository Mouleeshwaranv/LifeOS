import type { Tables } from '@/lib/supabase/types.gen'

export const taskPriorities = ['low', 'medium', 'high'] as const
export type TaskPriority = (typeof taskPriorities)[number]

export const taskDifficulties = ['easy', 'medium', 'hard', 'very_hard'] as const
export type TaskDifficulty = (typeof taskDifficulties)[number]

export const taskStatuses = ['pending', 'in_progress', 'completed'] as const
export type TaskStatus = (typeof taskStatuses)[number]

export type TaskRow = Tables<'tasks'>

export interface Task {
  id: string
  user_id: string
  title: string
  description: string
  priority: TaskPriority
  difficulty: TaskDifficulty
  status: TaskStatus
  due_at: string | null
  remind_at: string | null
  completed_at: string | null
  xp_awarded: number
  created_at: string
  updated_at: string
}

export interface TaskFilters {
  status?: TaskStatus | 'all'
  priority?: TaskPriority
  difficulty?: TaskDifficulty
  search?: string
}

/**
 * Descriptive fields only. Status, completion time and XP are owned by the
 * database functions and are deliberately absent from both input types.
 */
export interface CreateTaskInput {
  title: string
  description: string
  priority: TaskPriority
  difficulty: TaskDifficulty
  due_at: string | null
  remind_at: string | null
}

export interface UpdateTaskInput {
  title?: string
  description?: string
  priority?: TaskPriority
  difficulty?: TaskDifficulty
  due_at?: string | null
  remind_at?: string | null
}

export interface TaskCompletionResult {
  awarded: number
  xp_total: number
  xp_level: number
  snapshot_xp: number
}

export interface TaskStatusResult {
  new_status: TaskStatus
}

export const taskStatusLabels: Record<TaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  completed: 'Completed',
}

export const taskPriorityLabels: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

export const taskDifficultyLabels: Record<TaskDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  very_hard: 'Very hard',
}

export const activeTaskStatuses: readonly TaskStatus[] = ['pending', 'in_progress']

export function asTaskStatus(value: string): TaskStatus {
  return (taskStatuses as readonly string[]).includes(value) ? (value as TaskStatus) : 'pending'
}

export function asTaskPriority(value: string): TaskPriority {
  return (taskPriorities as readonly string[]).includes(value)
    ? (value as TaskPriority)
    : 'medium'
}

export function asTaskDifficulty(value: string): TaskDifficulty {
  return (taskDifficulties as readonly string[]).includes(value)
    ? (value as TaskDifficulty)
    : 'medium'
}

export function canStartTask(status: TaskStatus): boolean {
  return status === 'pending'
}

export function canCompleteTask(status: TaskStatus): boolean {
  return status !== 'completed'
}

export function canReopenTask(status: TaskStatus): boolean {
  return status === 'completed'
}

export function isTaskOverdue(
  task: Pick<Task, 'status' | 'due_at'>,
  now: Date = new Date(),
): boolean {
  if (task.status === 'completed' || task.due_at === null) return false

  const dueAt = Date.parse(task.due_at)
  return !Number.isNaN(dueAt) && dueAt < now.getTime()
}
