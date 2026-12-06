import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({ getUserStats: vi.fn() }))

const auth = vi.hoisted(() => ({ userId: 'user-1' as string | null }))

vi.mock('./api', () => api)
vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => ({ user: auth.userId ? { id: auth.userId } : null }),
}))

const { useInvalidateUserStats, userStatsKeys, useUserStats } = await import('./queries')

const stats = {
  total_xp: 750,
  level: 2,
  current_streak: 3,
  longest_streak: 5,
  last_active_on: '2026-12-03',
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
  auth.userId = 'user-1'
})

describe('userStatsKeys', () => {
  it('scopes statistics keys to the user', () => {
    expect(userStatsKeys.current('user-a')).toEqual(['user-stats', 'user-a', 'current'])
    expect(userStatsKeys.current('user-b')).not.toEqual(userStatsKeys.current('user-a'))
  })
})

describe('useUserStats', () => {
  it('loads the signed-in user statistics', async () => {
    api.getUserStats.mockResolvedValue(stats)
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useUserStats(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toEqual(stats)
    expect(api.getUserStats).toHaveBeenCalledWith(
      expect.objectContaining({ expectedUserId: 'user-1' }),
    )
  })

  it('exposes a missing statistics row as null', async () => {
    api.getUserStats.mockResolvedValue(null)
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useUserStats(), { wrapper })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data).toBeNull()
  })

  it('surfaces query errors', async () => {
    api.getUserStats.mockRejectedValue(new Error('network down'))
    const { wrapper } = createWrapper()

    const { result } = renderHook(() => useUserStats(), { wrapper })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.error).toMatchObject({ message: 'network down' })
  })

  it('does not fetch while signed out', () => {
    auth.userId = null
    const { wrapper } = createWrapper()

    renderHook(() => useUserStats(), { wrapper })

    expect(api.getUserStats).not.toHaveBeenCalled()
  })
})

describe('useInvalidateUserStats', () => {
  it('invalidates only the owner statistics query', async () => {
    const { queryClient, wrapper } = createWrapper()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useInvalidateUserStats(), { wrapper })
    await result.current('user-a')

    expect(invalidate).toHaveBeenCalledWith({ queryKey: userStatsKeys.all('user-a') })
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: userStatsKeys.all('user-b') })
  })

  it('does nothing when the owner is unknown', async () => {
    const { queryClient, wrapper } = createWrapper()
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useInvalidateUserStats(), { wrapper })
    await result.current(null)

    expect(invalidate).not.toHaveBeenCalled()
  })
})
