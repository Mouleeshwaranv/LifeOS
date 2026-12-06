import type { UserReadOptions } from '@/lib/query/read-options'
import type { TablesInsert, TablesUpdate } from '@/lib/supabase/types.gen'
import { supabase } from '@/lib/supabase/client'

import { createTaskSchema, taskFiltersSchema, updateTaskSchema } from './schemas'
import {
  asTaskDifficulty,
  asTaskPriority,
  asTaskStatus,
  type CreateTaskInput,
  type Task,
  type TaskCompletionResult,
  type TaskFilters,
  type TaskRow,
  type TaskStatusResult,
  type UpdateTaskInput,
} from './types'

type TaskDescriptiveInsert = Pick<
  TablesInsert<'tasks'>,
  'title' | 'description' | 'priority' | 'difficulty' | 'due_at' | 'remind_at'
> & { user_id: string }

type TaskDescriptiveUpdate = Pick<
  TablesUpdate<'tasks'>,
  'title' | 'description' | 'priority' | 'difficulty' | 'due_at' | 'remind_at'
>

async function requireUserId(expectedUserId?: string): Promise<string> {
  const { data, error } = await supabase.auth.getUser()

  if (error) throw new Error(error.message)
  if (!data.user) throw new Error('You need to be signed in to manage tasks.')
  if (expectedUserId && data.user.id !== expectedUserId) {
    throw new Error('Your session changed while data was loading. Please try again.')
  }

  return data.user.id
}

function mapTask(row: TaskRow): Task {
  return {
    ...row,
    priority: asTaskPriority(row.priority),
    difficulty: asTaskDifficulty(row.difficulty),
    status: asTaskStatus(row.status),
  }
}

export async function getTasks(
  filters: TaskFilters = {},
  options: UserReadOptions = {},
): Promise<Task[]> {
  const parsed = taskFiltersSchema.parse(filters)
  const userId = await requireUserId(options.expectedUserId)

  let query = supabase.from('tasks').select('*').eq('user_id', userId)

  if (parsed.status && parsed.status !== 'all') {
    query = query.eq('status', parsed.status)
  }
  if (parsed.priority) {
    query = query.eq('priority', parsed.priority)
  }
  if (parsed.difficulty) {
    query = query.eq('difficulty', parsed.difficulty)
  }
  if (parsed.search) {
    query = query.ilike('title', `%${parsed.search}%`)
  }

  let request = query
    .order('due_at', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (options.signal) {
    request = request.abortSignal(options.signal)
  }

  const { data, error } = await request

  if (error) throw new Error(error.message)
  return (data ?? []).map(mapTask)
}

export async function getTaskById(id: string, options: UserReadOptions = {}): Promise<Task> {
  const userId = await requireUserId(options.expectedUserId)

  let query = supabase.from('tasks').select('*').eq('id', id).eq('user_id', userId)

  if (options.signal) {
    query = query.abortSignal(options.signal)
  }

  const { data, error } = await query.maybeSingle()

  if (error) throw new Error(error.message)
  if (!data) throw new Error('Task not found.')

  return mapTask(data)
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const parsed = createTaskSchema.parse(input)
  const userId = await requireUserId()

  const payload: TaskDescriptiveInsert = {
    user_id: userId,
    title: parsed.title,
    description: parsed.description,
    priority: parsed.priority,
    difficulty: parsed.difficulty,
    due_at: parsed.due_at,
    remind_at: parsed.remind_at,
  }

  const { data, error } = await supabase.from('tasks').insert(payload).select('*').single()

  if (error) throw new Error(error.message)
  return mapTask(data)
}

export async function updateTask(id: string, input: UpdateTaskInput): Promise<Task> {
  const parsed = updateTaskSchema.parse(input)
  const userId = await requireUserId()

  // Build the patch explicitly so status, completed_at and xp_awarded can
  // never be forwarded to PostgREST, even if a caller bypasses the types.
  const patch: TaskDescriptiveUpdate = {}

  if (parsed.title !== undefined) patch.title = parsed.title
  if (parsed.description !== undefined) patch.description = parsed.description
  if (parsed.priority !== undefined) patch.priority = parsed.priority
  if (parsed.difficulty !== undefined) patch.difficulty = parsed.difficulty
  if (parsed.due_at !== undefined) patch.due_at = parsed.due_at
  if (parsed.remind_at !== undefined) patch.remind_at = parsed.remind_at

  if (Object.keys(patch).length === 0) {
    return getTaskById(id)
  }

  const { data, error } = await supabase
    .from('tasks')
    .update(patch)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) throw new Error(error.message)
  return mapTask(data)
}

export async function deleteTask(id: string): Promise<void> {
  const userId = await requireUserId()

  const { data, error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')

  if (error) throw new Error(error.message)
  if (!data || data.length === 0) throw new Error('Task not found.')
}

export async function startTask(id: string): Promise<TaskStatusResult> {
  await requireUserId()

  const { data, error } = await supabase.rpc('start_task', { p_task_id: id })

  if (error) throw new Error(error.message)
  const row = data?.[0]
  if (!row) throw new Error('The task status did not change.')

  return { new_status: asTaskStatus(row.new_status) }
}

export async function completeTask(id: string): Promise<TaskCompletionResult> {
  await requireUserId()

  const { data, error } = await supabase.rpc('complete_task', { p_task_id: id })

  if (error) throw new Error(error.message)
  const row = data?.[0]
  if (!row) throw new Error('The task completion did not return a result.')

  return {
    awarded: row.awarded,
    xp_total: row.xp_total,
    xp_level: row.xp_level,
    snapshot_xp: row.snapshot_xp,
  }
}

export async function reopenTask(id: string): Promise<TaskStatusResult> {
  await requireUserId()

  const { data, error } = await supabase.rpc('reopen_task', { p_task_id: id })

  if (error) throw new Error(error.message)
  const row = data?.[0]
  if (!row) throw new Error('The task status did not change.')

  return { new_status: asTaskStatus(row.new_status) }
}
