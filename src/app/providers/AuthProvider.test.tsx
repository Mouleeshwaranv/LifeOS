import type { Session } from '@supabase/supabase-js'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { StrictMode, type ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { GOOGLE_AUTH_DISABLED_MESSAGE, GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE } from './auth-errors'
import { AuthProvider } from './AuthProvider'
import { useAuth, type Profile } from './AuthContext'

const featureState = vi.hoisted(() => ({ googleAuth: false }))

const supabaseMock = vi.hoisted(() => ({
  auth: {
    getSession: vi.fn(),
    onAuthStateChange: vi.fn(),
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    resend: vi.fn(),
    signInWithOAuth: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(),
    verifyOtp: vi.fn(),
    exchangeCodeForSession: vi.fn(),
    setSession: vi.fn(),
    signOut: vi.fn(),
  },
  from: vi.fn(),
}))

vi.mock('@/config/features', () => ({ features: featureState }))
vi.mock('@/lib/supabase/client', () => ({ supabase: supabaseMock }))

type ProfileResult = { data: Profile | null; error: { message: string } | null }

let authListener: ((event: string, session: Session | null) => void) | null = null
let profileRequests: string[] = []

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })

  return { promise, resolve, reject }
}

function sessionFor(id: string): Session {
  return { user: { id, email: `${id}@lifeos.app` } } as Session
}

function profileFor(id: string): Profile {
  return { id, display_name: id.toUpperCase() } as Profile
}

function mockProfileLoader(load: (id: string) => Promise<ProfileResult>) {
  profileRequests = []
  supabaseMock.from.mockImplementation(() => ({
    select: () => ({
      eq: (_column: string, id: string) => ({
        maybeSingle: () => {
          profileRequests.push(id)
          return load(id)
        },
      }),
    }),
  }))
}

function createHarness({ strict = false }: { strict?: boolean } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    const tree = (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    )

    return strict ? <StrictMode>{tree}</StrictMode> : tree
  }

  return {
    queryClient,
    Wrapper,
    fireAuthEvent(event: string, session: Session | null) {
      act(() => {
        authListener?.(event, session)
      })
    },
  }
}

function renderAuthHarness(options: { strict?: boolean } = {}) {
  const harness = createHarness(options)
  const { result, unmount } = renderHook(() => useAuth(), { wrapper: harness.Wrapper })
  return { result, unmount, ...harness }
}

async function renderAuth() {
  const harness = renderAuthHarness()
  await waitFor(() => expect(harness.result.current.isLoading).toBe(false))
  return harness
}

beforeEach(() => {
  vi.clearAllMocks()
  featureState.googleAuth = false
  authListener = null
  profileRequests = []

  supabaseMock.auth.getSession.mockResolvedValue({ data: { session: null }, error: null })
  supabaseMock.auth.onAuthStateChange.mockImplementation(
    (callback: (event: string, session: Session | null) => void) => {
      authListener = callback
      return { data: { subscription: { unsubscribe: vi.fn() } } }
    },
  )
  supabaseMock.auth.signInWithPassword.mockResolvedValue({
    data: { user: { id: 'user-1' }, session: {} },
    error: null,
  })
  supabaseMock.auth.signUp.mockResolvedValue({
    data: { user: { id: 'user-1' }, session: null },
    error: null,
  })
  supabaseMock.auth.resend.mockResolvedValue({ data: {}, error: null })
  supabaseMock.auth.signInWithOAuth.mockResolvedValue({
    data: { provider: 'google', url: 'https://accounts.google.com/o/oauth2/auth' },
    error: null,
  })
  supabaseMock.auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null })
  supabaseMock.auth.updateUser.mockResolvedValue({ data: { user: {} }, error: null })
  supabaseMock.auth.verifyOtp.mockResolvedValue({
    data: { user: { id: 'user-1' }, session: {} },
    error: null,
  })
  supabaseMock.auth.exchangeCodeForSession.mockResolvedValue({
    data: { user: { id: 'user-1' }, session: {} },
    error: null,
  })
  supabaseMock.auth.setSession.mockResolvedValue({
    data: { user: { id: 'user-1' }, session: {} },
    error: null,
  })
  supabaseMock.auth.signOut.mockResolvedValue({ error: null })
  mockProfileLoader(async (id) => ({ data: profileFor(id), error: null }))
})

describe('AuthProvider', () => {
  it('signs in with the email provider', async () => {
    const auth = await renderAuth()

    const result = await auth.result.current.signInWithPassword('explorer@lifeos.app', 'secret123')

    expect(supabaseMock.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'explorer@lifeos.app',
      password: 'secret123',
    })
    expect(result.error).toBeNull()
  })

  it('signs up with the email provider and profile metadata', async () => {
    const auth = await renderAuth()

    const result = await auth.result.current.signUp({
      email: 'explorer@lifeos.app',
      password: 'secret123',
      username: 'explorer',
      displayName: 'Explorer',
    })

    expect(supabaseMock.auth.signUp).toHaveBeenCalledWith({
      email: 'explorer@lifeos.app',
      password: 'secret123',
      options: {
        data: { username: 'explorer', full_name: 'Explorer' },
        emailRedirectTo: `${window.location.origin}/auth/callback?next=%2Fdashboard`,
      },
    })
    expect(result.error).toBeNull()
    expect(result.needsEmailConfirmation).toBe(true)
  })

  it('resends the confirmation email through the callback route', async () => {
    const auth = await renderAuth()

    const result = await auth.result.current.resendConfirmation('explorer@lifeos.app')

    expect(supabaseMock.auth.resend).toHaveBeenCalledWith({
      type: 'signup',
      email: 'explorer@lifeos.app',
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=%2Fdashboard`,
      },
    })
    expect(result.error).toBeNull()
  })

  it('requests a password reset that returns to the reset page', async () => {
    const auth = await renderAuth()

    const result = await auth.result.current.requestPasswordReset('explorer@lifeos.app')

    expect(supabaseMock.auth.resetPasswordForEmail).toHaveBeenCalledWith('explorer@lifeos.app', {
      redirectTo: `${window.location.origin}/auth/callback?next=%2Freset-password`,
    })
    expect(result.error).toBeNull()
  })

  it('updates the password for the recovery session', async () => {
    const auth = await renderAuth()

    const result = await auth.result.current.updatePassword('new-secret-123')

    expect(supabaseMock.auth.updateUser).toHaveBeenCalledWith({ password: 'new-secret-123' })
    expect(result.error).toBeNull()
  })

  it('verifies an email token_hash', async () => {
    const auth = await renderAuth()

    const result = await auth.result.current.confirmEmail({ tokenHash: 'hash-1', type: 'signup' })

    expect(supabaseMock.auth.verifyOtp).toHaveBeenCalledWith({
      token_hash: 'hash-1',
      type: 'signup',
    })
    expect(result.error).toBeNull()
  })

  it('exchanges a PKCE code', async () => {
    const auth = await renderAuth()

    const result = await auth.result.current.confirmEmail({ code: 'pkce-code' })

    expect(supabaseMock.auth.exchangeCodeForSession).toHaveBeenCalledWith('pkce-code')
    expect(result.error).toBeNull()
  })

  it('restores an implicit-flow session from the URL hash', async () => {
    window.location.hash = '#access_token=access-1&refresh_token=refresh-1'
    const auth = await renderAuth()

    const result = await auth.result.current.confirmEmail({})

    expect(supabaseMock.auth.setSession).toHaveBeenCalledWith({
      access_token: 'access-1',
      refresh_token: 'refresh-1',
    })
    expect(result.error).toBeNull()

    window.location.hash = ''
  })

  it('reports an invalid link when no credentials are present', async () => {
    const auth = await renderAuth()

    const result = await auth.result.current.confirmEmail({})

    expect(result.error).toBe('This confirmation link is invalid or has expired.')
    expect(supabaseMock.auth.verifyOtp).not.toHaveBeenCalled()
  })

  it('never calls the Google provider when the feature is disabled', async () => {
    const auth = await renderAuth()

    expect(auth.result.current.googleAuthEnabled).toBe(false)

    const result = await auth.result.current.signInWithGoogle()

    expect(result.error).toBe(GOOGLE_AUTH_DISABLED_MESSAGE)
    expect(supabaseMock.auth.signInWithOAuth).not.toHaveBeenCalled()
  })

  it('requests Google only when the feature is enabled', async () => {
    featureState.googleAuth = true
    const auth = await renderAuth()

    expect(auth.result.current.googleAuthEnabled).toBe(true)

    const result = await auth.result.current.signInWithGoogle()

    expect(supabaseMock.auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=%2Fdashboard` },
    })
    expect(result.error).toBeNull()
  })

  it('maps a disabled provider response to a clear message', async () => {
    featureState.googleAuth = true
    supabaseMock.auth.signInWithOAuth.mockResolvedValue({
      data: { provider: 'google', url: null },
      error: { message: 'Unsupported provider: provider is not enabled' },
    })

    const auth = await renderAuth()
    const result = await auth.result.current.signInWithGoogle()

    expect(result.error).toBe(GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE)
  })
})

describe('AuthProvider session ordering', () => {
  it('does not let a stale getSession response overwrite a newer auth event', async () => {
    const initialSession = deferred<{ data: { session: Session | null }; error: null }>()
    supabaseMock.auth.getSession.mockReturnValue(initialSession.promise)

    const auth = renderAuthHarness()

    auth.fireAuthEvent('SIGNED_IN', sessionFor('user-b'))
    await waitFor(() => expect(auth.result.current.user?.id).toBe('user-b'))
    await waitFor(() => expect(auth.result.current.profile?.id).toBe('user-b'))

    await act(async () => {
      initialSession.resolve({ data: { session: sessionFor('user-a') }, error: null })
      await Promise.resolve()
    })

    expect(auth.result.current.user?.id).toBe('user-b')
    expect(auth.result.current.profile?.id).toBe('user-b')
    expect(profileRequests).not.toContain('user-a')
  })

  it('applies the initial getSession result when no event wins', async () => {
    const initialSession = deferred<{ data: { session: Session | null }; error: null }>()
    supabaseMock.auth.getSession.mockReturnValue(initialSession.promise)

    const auth = renderAuthHarness()

    await act(async () => {
      initialSession.resolve({ data: { session: sessionFor('user-a') }, error: null })
      await Promise.resolve()
    })

    await waitFor(() => expect(auth.result.current.user?.id).toBe('user-a'))
    await waitFor(() => expect(auth.result.current.profile?.id).toBe('user-a'))
  })

  it('does not let a stale getSession response resurrect a signed-out session', async () => {
    const initialSession = deferred<{ data: { session: Session | null }; error: null }>()
    supabaseMock.auth.getSession.mockReturnValue(initialSession.promise)

    const auth = renderAuthHarness()

    auth.fireAuthEvent('SIGNED_OUT', null)
    await waitFor(() => expect(auth.result.current.isLoading).toBe(false))

    await act(async () => {
      initialSession.resolve({ data: { session: sessionFor('user-a') }, error: null })
      await Promise.resolve()
    })

    expect(auth.result.current.user).toBeNull()
    expect(auth.result.current.profile).toBeNull()
  })

  it('clears private query data when a different account signs in', async () => {
    supabaseMock.auth.getSession.mockResolvedValue({
      data: { session: sessionFor('user-a') },
      error: null,
    })
    const auth = renderAuthHarness()
    await waitFor(() => expect(auth.result.current.user?.id).toBe('user-a'))

    const taskKey = ['tasks', 'user-a', 'list', {}] as const
    const publicKey = ['public-config'] as const
    auth.queryClient.setQueryData(taskKey, [{ id: 'task-a' }])
    auth.queryClient.setQueryData(publicKey, { theme: 'dark' })

    auth.fireAuthEvent('SIGNED_IN', sessionFor('user-b'))

    await waitFor(() => expect(auth.result.current.user?.id).toBe('user-b'))
    expect(auth.queryClient.getQueryData(taskKey)).toBeUndefined()
    expect(auth.queryClient.getQueryData(publicKey)).toEqual({ theme: 'dark' })
  })

  it('does not let a stale profile response overwrite a newer account', async () => {
    const profileA = deferred<ProfileResult>()
    mockProfileLoader((id) => {
      if (id === 'user-a') return profileA.promise
      return Promise.resolve({ data: profileFor(id), error: null })
    })
    supabaseMock.auth.getSession.mockResolvedValue({
      data: { session: sessionFor('user-a') },
      error: null,
    })

    const auth = renderAuthHarness()
    await waitFor(() => expect(profileRequests).toContain('user-a'))

    auth.fireAuthEvent('SIGNED_IN', sessionFor('user-b'))
    await waitFor(() => expect(auth.result.current.profile?.id).toBe('user-b'))

    await act(async () => {
      profileA.resolve({ data: profileFor('user-a'), error: null })
      await Promise.resolve()
    })

    expect(auth.result.current.profile?.id).toBe('user-b')
  })

  it('preserves cache and profile on a same-user token refresh', async () => {
    supabaseMock.auth.getSession.mockResolvedValue({
      data: { session: sessionFor('user-a') },
      error: null,
    })
    const auth = renderAuthHarness()
    await waitFor(() => expect(auth.result.current.profile?.id).toBe('user-a'))

    const taskKey = ['tasks', 'user-a', 'list', {}] as const
    auth.queryClient.setQueryData(taskKey, [{ id: 'task-a' }])
    const removeQueries = vi.spyOn(auth.queryClient, 'removeQueries')
    const requestsBefore = profileRequests.length

    auth.fireAuthEvent('TOKEN_REFRESHED', sessionFor('user-a'))
    await act(async () => {
      await Promise.resolve()
    })

    expect(auth.queryClient.getQueryData(taskKey)).toEqual([{ id: 'task-a' }])
    expect(profileRequests).toHaveLength(requestsBefore)
    expect(removeQueries).not.toHaveBeenCalled()
    expect(auth.result.current.profile?.id).toBe('user-a')
  })

  it('keeps an in-flight profile load valid across a same-user token refresh', async () => {
    const profileA = deferred<ProfileResult>()
    mockProfileLoader((id) =>
      id === 'user-a' ? profileA.promise : Promise.resolve({ data: profileFor(id), error: null }),
    )
    supabaseMock.auth.getSession.mockResolvedValue({
      data: { session: sessionFor('user-a') },
      error: null,
    })

    const auth = renderAuthHarness()
    await waitFor(() => expect(profileRequests).toContain('user-a'))

    auth.fireAuthEvent('TOKEN_REFRESHED', sessionFor('user-a'))

    await act(async () => {
      profileA.resolve({ data: profileFor('user-a'), error: null })
      await Promise.resolve()
    })

    expect(auth.result.current.profile?.id).toBe('user-a')
  })

  it('resets session, profile and private cache immediately on sign-out', async () => {
    supabaseMock.auth.getSession.mockResolvedValue({
      data: { session: sessionFor('user-a') },
      error: null,
    })
    const auth = renderAuthHarness()
    await waitFor(() => expect(auth.result.current.profile?.id).toBe('user-a'))

    const taskKey = ['tasks', 'user-a', 'list', {}] as const
    auth.queryClient.setQueryData(taskKey, [{ id: 'task-a' }])

    await act(async () => {
      const result = await auth.result.current.signOut()
      expect(result.error).toBeNull()
    })

    expect(auth.result.current.user).toBeNull()
    expect(auth.result.current.profile).toBeNull()
    expect(auth.queryClient.getQueryData(taskKey)).toBeUndefined()
  })
})

describe('AuthProvider StrictMode and unmount safety', () => {
  it('loads the profile after the StrictMode setup/cleanup/setup cycle', async () => {
    const initialSession = deferred<{
      data: { session: Session | null }
      error: null
    }>()
    supabaseMock.auth.getSession.mockReturnValue(initialSession.promise)

    const auth = renderAuthHarness({ strict: true })

    await act(async () => {
      initialSession.resolve({ data: { session: sessionFor('user-a') }, error: null })
      await Promise.resolve()
    })

    await waitFor(() => expect(auth.result.current.user?.id).toBe('user-a'))
    await waitFor(() => expect(auth.result.current.profile?.id).toBe('user-a'))
    expect(profileRequests).toEqual(['user-a'])
  })

  it('ignores a session restored after the provider unmounts', async () => {
    const initialSession = deferred<{
      data: { session: Session | null }
      error: null
    }>()
    supabaseMock.auth.getSession.mockReturnValue(initialSession.promise)

    const auth = renderAuthHarness({ strict: true })
    auth.unmount()

    await act(async () => {
      initialSession.resolve({ data: { session: sessionFor('user-a') }, error: null })
      await Promise.resolve()
    })

    expect(profileRequests).toEqual([])
    expect(auth.result.current.user).toBeNull()
    expect(auth.result.current.profile).toBeNull()
  })

  it('does not refresh state from a profile response that resolves after unmount', async () => {
    const profile = deferred<ProfileResult>()
    mockProfileLoader(() => profile.promise)
    supabaseMock.auth.getSession.mockResolvedValue({
      data: { session: sessionFor('user-a') },
      error: null,
    })

    const auth = renderAuthHarness({ strict: true })
    await waitFor(() => expect(profileRequests).toContain('user-a'))

    auth.unmount()

    await act(async () => {
      profile.resolve({ data: profileFor('user-a'), error: null })
      await Promise.resolve()
    })

    expect(profileRequests).toEqual(['user-a'])
    expect(auth.result.current.profile).toBeNull()
  })
})
