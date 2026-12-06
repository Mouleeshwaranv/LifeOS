import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  type FakeResult = { data: unknown; error: unknown }

  let currentResult: FakeResult = { data: null, error: null }
  let authResult: FakeResult = { data: { user: { id: 'user-1' } }, error: null }

  const builder = {
    select: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    abortSignal: vi.fn(() => builder),
    maybeSingle: vi.fn(() => Promise.resolve(currentResult)),
  }

  return {
    builder,
    getUser: vi.fn(() => Promise.resolve(authResult)),
    from: vi.fn(() => builder),
    setResult: (result: FakeResult) => {
      currentResult = result
    },
    setAuthResult: (result: FakeResult) => {
      authResult = result
    },
  }
})

vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    auth: { getUser: mocks.getUser },
    from: mocks.from,
  },
}))

const { getUserStats } = await import('./api')

const statsRow = {
  total_xp: 750,
  level: 2,
  current_streak: 3,
  longest_streak: 5,
  last_active_on: '2026-12-03',
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.setAuthResult({ data: { user: { id: 'user-1' } }, error: null })
  mocks.setResult({ data: statsRow, error: null })
})

describe('getUserStats', () => {
  it('loads only the signed-in user statistics fields', async () => {
    const stats = await getUserStats()

    expect(mocks.getUser).toHaveBeenCalled()
    expect(mocks.from).toHaveBeenCalledWith('user_stats')
    expect(mocks.builder.select).toHaveBeenCalledWith(
      'total_xp, level, current_streak, longest_streak, last_active_on',
    )
    expect(mocks.builder.eq).toHaveBeenCalledWith('user_id', 'user-1')
    expect(stats).toEqual(statsRow)
  })

  it('returns null when the statistics row is missing', async () => {
    mocks.setResult({ data: null, error: null })

    await expect(getUserStats()).resolves.toBeNull()
  })

  it('throws a useful error when the query fails', async () => {
    mocks.setResult({ data: null, error: { message: 'permission denied' } })

    await expect(getUserStats()).rejects.toThrow('permission denied')
  })

  it('throws when the session cannot be read', async () => {
    mocks.setAuthResult({ data: { user: null }, error: { message: 'session expired' } })

    await expect(getUserStats()).rejects.toThrow('session expired')
  })

  it('throws when no user is signed in', async () => {
    mocks.setAuthResult({ data: { user: null }, error: null })

    await expect(getUserStats()).rejects.toThrow(
      'You need to be signed in to view your statistics.',
    )
  })

  it('rejects a read when the session no longer matches the query owner', async () => {
    await expect(getUserStats({ expectedUserId: 'user-a' })).rejects.toThrow(
      'Your session changed while data was loading. Please try again.',
    )
    expect(mocks.from).not.toHaveBeenCalled()
  })

  it('forwards the abort signal to the Supabase request', async () => {
    const controller = new AbortController()

    await getUserStats({ signal: controller.signal })

    expect(mocks.builder.abortSignal).toHaveBeenCalledWith(controller.signal)
  })
})
