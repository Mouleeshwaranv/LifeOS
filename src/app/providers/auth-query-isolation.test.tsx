import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ getTasks: vi.fn() }))
const auth = vi.hoisted(() => ({ userId: 'user-a' as string | null }))

vi.mock('@/modules/tasks/api', () => api)
vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => ({ user: auth.userId ? { id: auth.userId } : null }),
}))

const { taskKeys, useTasks } = await import('@/modules/tasks/queries')

function makeTask(id: string, userId: string, title: string) {
  return {
    id,
    user_id: userId,
    title,
    description: '',
    priority: 'medium' as const,
    difficulty: 'medium' as const,
    status: 'pending' as const,
    due_at: null,
    remind_at: null,
    completed_at: null,
    xp_awarded: 0,
    created_at: '2026-12-01T08:00:00.000Z',
    updated_at: '2026-12-01T08:00:00.000Z',
  }
}

const taskA = makeTask('task-a', 'user-a', 'Account A task')
const taskB = makeTask('task-b', 'user-b', 'Account B task')

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })

  return { promise, resolve, reject }
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return {
    queryClient,
    wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    },
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.userId = 'user-a'
})

describe('auth and query isolation', () => {
  it('never exposes account A data to account B when A resolves later', async () => {
    const pendingA = deferred<Array<typeof taskA>>()
    api.getTasks.mockImplementation((_filters, options: { expectedUserId: string }) => {
      if (options.expectedUserId === 'user-a') return pendingA.promise
      return Promise.resolve([taskB])
    })

    const { queryClient, wrapper } = createWrapper()
    const { result, rerender } = renderHook(() => useTasks(), { wrapper })

    await waitFor(() =>
      expect(api.getTasks).toHaveBeenCalledWith(
        {},
        expect.objectContaining({
          expectedUserId: 'user-a',
        }),
      ),
    )

    auth.userId = 'user-b'
    rerender()

    await waitFor(() => expect(result.current.data).toEqual([taskB]))
    expect(queryClient.getQueryData(taskKeys.list('user-b', {}))).toEqual([taskB])

    pendingA.resolve([taskA])

    // The abandoned account-A observer is gone, so TanStack cancels the
    // in-flight fetch and does not retain its result.
    await act(async () => {
      await Promise.resolve()
    })

    expect(result.current.data).toEqual([taskB])
    expect(queryClient.getQueryData(taskKeys.list('user-b', {}))).toEqual([taskB])
    expect(queryClient.getQueryData(taskKeys.list('user-a', {}))).toBeUndefined()
    expect(result.current.data).not.toContainEqual(taskA)
  })

  it('reads only the active account key after a direct switch', async () => {
    api.getTasks.mockResolvedValue([taskA])
    const { queryClient, wrapper } = createWrapper()
    const { result, rerender } = renderHook(() => useTasks(), { wrapper })

    await waitFor(() => expect(result.current.data).toEqual([taskA]))

    api.getTasks.mockResolvedValue([taskB])
    auth.userId = 'user-b'
    rerender()

    await waitFor(() => expect(result.current.data).toEqual([taskB]))

    expect(api.getTasks).toHaveBeenLastCalledWith(
      {},
      expect.objectContaining({ expectedUserId: 'user-b' }),
    )
    expect(queryClient.getQueryData(taskKeys.list('user-a', {}))).toEqual([taskA])
    expect(queryClient.getQueryData(taskKeys.list('user-b', {}))).toEqual([taskB])
  })

  it('does not fetch tasks while signed out', () => {
    auth.userId = null
    const { wrapper } = createWrapper()

    renderHook(() => useTasks(), { wrapper })

    expect(api.getTasks).not.toHaveBeenCalled()
  })
})
