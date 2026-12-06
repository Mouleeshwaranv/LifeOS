import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { userStatsKeys } from '@/modules/gamification/queries'
import { clearPrivateQueryCache } from '@/lib/query/private-cache'

const api = vi.hoisted(() => ({
  completeTask: vi.fn(),
  createTask: vi.fn(),
  deleteTask: vi.fn(),
  getTaskById: vi.fn(),
  getTasks: vi.fn(),
  reopenTask: vi.fn(),
  startTask: vi.fn(),
  updateTask: vi.fn(),
}))

const auth = vi.hoisted(() => ({ userId: 'user-1' as string | null }))

vi.mock('./api', () => api)
vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => ({ user: auth.userId ? { id: auth.userId } : null }),
}))

const { taskKeys, useCompleteTask, useCreateTask, useDeleteTask, useReopenTask, useTasks } =
  await import('./queries')

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return {
    queryClient,
    wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    },
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })

  return { promise, resolve, reject }
}

const task = {
  id: 'task-1',
  user_id: 'user-1',
  title: 'Ship tasks',
  description: '',
  priority: 'high' as const,
  difficulty: 'hard' as const,
  status: 'pending' as const,
  due_at: null,
  remind_at: null,
  completed_at: null,
  xp_awarded: 0,
  created_at: '2026-12-01T08:00:00.000Z',
  updated_at: '2026-12-01T08:00:00.000Z',
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.userId = 'user-1'
})

describe('taskKeys', () => {
  it('scopes list and detail keys to the user', () => {
    expect(taskKeys.list('user-a', {})).toEqual(['tasks', 'user-a', 'list', {}])
    expect(taskKeys.detail('user-a', 'task-1')).toEqual(['tasks', 'user-a', 'detail', 'task-1'])
    expect(taskKeys.list('user-a', {})).not.toEqual(taskKeys.list('user-b', {}))
  })
})

describe('useCompleteTask', () => {
  it('refreshes the owner tasks and user statistics after completion', async () => {
    api.completeTask.mockResolvedValue({
      awarded: 50,
      xp_total: 750,
      xp_level: 2,
      snapshot_xp: 50,
    })
    const { queryClient, wrapper } = createWrapper()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useCompleteTask(), { wrapper })

    await result.current.mutateAsync('task-1')

    expect(api.completeTask).toHaveBeenCalledWith('task-1')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: taskKeys.all('user-1') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: userStatsKeys.all('user-1') })
  })

  it('invalidates only the initiating account after a switch', async () => {
    const completion = deferred<{
      awarded: number
      xp_total: number
      xp_level: number
      snapshot_xp: number
    }>()
    api.completeTask.mockReturnValue(completion.promise)

    const { queryClient, wrapper } = createWrapper()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const { result, rerender } = renderHook(() => useCompleteTask(), { wrapper })

    const mutation = result.current.mutateAsync('task-1')
    await waitFor(() => expect(api.completeTask).toHaveBeenCalledTimes(1))

    auth.userId = 'user-b'
    rerender()
    clearPrivateQueryCache(queryClient)

    completion.resolve({ awarded: 10, xp_total: 10, xp_level: 1, snapshot_xp: 10 })
    await mutation

    expect(invalidate).toHaveBeenCalledWith({ queryKey: taskKeys.all('user-1') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: userStatsKeys.all('user-1') })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: taskKeys.all('user-b') })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: userStatsKeys.all('user-b') })
  })

  it('does not invalidate stats or fabricate XP when completion fails', async () => {
    api.completeTask.mockRejectedValue(new Error('Completion failed'))

    const { queryClient, wrapper } = createWrapper()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useCompleteTask(), { wrapper })

    await expect(result.current.mutateAsync('task-1')).rejects.toThrow('Completion failed')

    expect(invalidate).not.toHaveBeenCalled()
    expect(result.current.data).toBeUndefined()
  })

  it('refreshes tasks and stats without adding XP when the server awards zero', async () => {
    const result = {
      awarded: 0,
      xp_total: 10,
      xp_level: 1,
      snapshot_xp: 10,
    }
    api.completeTask.mockResolvedValue(result)

    const { queryClient, wrapper } = createWrapper()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const { result: hook } = renderHook(() => useCompleteTask(), { wrapper })

    await expect(hook.current.mutateAsync('task-1')).resolves.toEqual(result)

    expect(invalidate).toHaveBeenCalledWith({ queryKey: taskKeys.all('user-1') })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: userStatsKeys.all('user-1') })
    expect(invalidate).toHaveBeenCalledTimes(2)
  })
})

describe('useReopenTask', () => {
  it('invalidates tasks without touching user stats because reopening leaves XP alone', async () => {
    api.reopenTask.mockResolvedValue({ new_status: 'pending' })

    const { queryClient, wrapper } = createWrapper()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useReopenTask(), { wrapper })

    await result.current.mutateAsync('task-1')

    expect(invalidate).toHaveBeenCalledWith({ queryKey: taskKeys.all('user-1') })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: userStatsKeys.all('user-1') })
  })

  it('uses the initiating owner when reopening finishes after an account switch', async () => {
    const reopening = deferred<{ new_status: 'pending' }>()
    api.reopenTask.mockReturnValue(reopening.promise)

    const { queryClient, wrapper } = createWrapper()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const { result, rerender } = renderHook(() => useReopenTask(), { wrapper })

    const mutation = result.current.mutateAsync('task-1')
    await waitFor(() => expect(api.reopenTask).toHaveBeenCalledTimes(1))

    auth.userId = 'user-b'
    rerender()
    clearPrivateQueryCache(queryClient)

    reopening.resolve({ new_status: 'pending' })
    await mutation

    expect(invalidate).toHaveBeenCalledWith({ queryKey: taskKeys.all('user-1') })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: taskKeys.all('user-b') })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: userStatsKeys.all('user-1') })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: userStatsKeys.all('user-b') })
  })
})

describe('useCreateTask', () => {
  it('uses the initiating owner when the mutation finishes after an account switch', async () => {
    const creation = deferred<typeof task>()
    api.createTask.mockReturnValue(creation.promise)

    const { queryClient, wrapper } = createWrapper()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const { result, rerender } = renderHook(() => useCreateTask(), { wrapper })

    const mutation = result.current.mutateAsync({
      title: 'New task',
      description: '',
      priority: 'medium',
      difficulty: 'medium',
      due_at: null,
      remind_at: null,
    })
    await waitFor(() => expect(api.createTask).toHaveBeenCalledTimes(1))

    auth.userId = 'user-b'
    rerender()
    clearPrivateQueryCache(queryClient)

    creation.resolve(task)
    await mutation

    expect(invalidate).toHaveBeenCalledWith({ queryKey: taskKeys.all('user-1') })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: taskKeys.all('user-b') })
  })
})

describe('useDeleteTask', () => {
  it('still rejects a zero-row delete after invalidating the owner', async () => {
    api.deleteTask.mockRejectedValue(new Error('Task not found.'))
    const { queryClient, wrapper } = createWrapper()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const { result } = renderHook(() => useDeleteTask(), { wrapper })

    await expect(result.current.mutateAsync('task-1')).rejects.toThrow('Task not found.')

    expect(invalidate).toHaveBeenCalledWith({ queryKey: taskKeys.all('user-1') })
  })

  it('reconciles a stale row without turning the failure into success', async () => {
    api.getTasks.mockResolvedValueOnce([task]).mockResolvedValue([])
    api.deleteTask.mockRejectedValue(new Error('Task not found.'))
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => ({ tasks: useTasks(), deleteTask: useDeleteTask() }), {
      wrapper,
    })

    await waitFor(() => expect(result.current.tasks.data).toEqual([task]))

    await expect(result.current.deleteTask.mutateAsync('task-1')).rejects.toThrow('Task not found.')

    await waitFor(() => expect(result.current.tasks.data).toEqual([]))
  })
})
