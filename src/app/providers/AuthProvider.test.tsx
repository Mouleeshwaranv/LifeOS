import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { GOOGLE_AUTH_DISABLED_MESSAGE, GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE } from './auth-errors'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './AuthContext'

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

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    )
  }
}

async function renderAuth() {
  const { result } = renderHook(() => useAuth(), { wrapper: createWrapper() })
  await waitFor(() => expect(result.current.isLoading).toBe(false))
  return result
}

beforeEach(() => {
  vi.clearAllMocks()
  featureState.googleAuth = false

  supabaseMock.auth.getSession.mockResolvedValue({ data: { session: null }, error: null })
  supabaseMock.auth.onAuthStateChange.mockReturnValue({
    data: { subscription: { unsubscribe: vi.fn() } },
  })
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
})

describe('AuthProvider', () => {
  it('signs in with the email provider', async () => {
    const auth = await renderAuth()

    const result = await auth.current.signInWithPassword('explorer@lifeos.app', 'secret123')

    expect(supabaseMock.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'explorer@lifeos.app',
      password: 'secret123',
    })
    expect(result.error).toBeNull()
  })

  it('signs up with the email provider and profile metadata', async () => {
    const auth = await renderAuth()

    const result = await auth.current.signUp({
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

    const result = await auth.current.resendConfirmation('explorer@lifeos.app')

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

    const result = await auth.current.requestPasswordReset('explorer@lifeos.app')

    expect(supabaseMock.auth.resetPasswordForEmail).toHaveBeenCalledWith('explorer@lifeos.app', {
      redirectTo: `${window.location.origin}/auth/callback?next=%2Freset-password`,
    })
    expect(result.error).toBeNull()
  })

  it('updates the password for the recovery session', async () => {
    const auth = await renderAuth()

    const result = await auth.current.updatePassword('new-secret-123')

    expect(supabaseMock.auth.updateUser).toHaveBeenCalledWith({ password: 'new-secret-123' })
    expect(result.error).toBeNull()
  })

  it('verifies an email token_hash', async () => {
    const auth = await renderAuth()

    const result = await auth.current.confirmEmail({ tokenHash: 'hash-1', type: 'signup' })

    expect(supabaseMock.auth.verifyOtp).toHaveBeenCalledWith({
      token_hash: 'hash-1',
      type: 'signup',
    })
    expect(result.error).toBeNull()
  })

  it('exchanges a PKCE code', async () => {
    const auth = await renderAuth()

    const result = await auth.current.confirmEmail({ code: 'pkce-code' })

    expect(supabaseMock.auth.exchangeCodeForSession).toHaveBeenCalledWith('pkce-code')
    expect(result.error).toBeNull()
  })

  it('restores an implicit-flow session from the URL hash', async () => {
    window.location.hash = '#access_token=access-1&refresh_token=refresh-1'
    const auth = await renderAuth()

    const result = await auth.current.confirmEmail({})

    expect(supabaseMock.auth.setSession).toHaveBeenCalledWith({
      access_token: 'access-1',
      refresh_token: 'refresh-1',
    })
    expect(result.error).toBeNull()

    window.location.hash = ''
  })

  it('reports an invalid link when no credentials are present', async () => {
    const auth = await renderAuth()

    const result = await auth.current.confirmEmail({})

    expect(result.error).toBe('This confirmation link is invalid or has expired.')
    expect(supabaseMock.auth.verifyOtp).not.toHaveBeenCalled()
  })

  it('never calls the Google provider when the feature is disabled', async () => {
    const auth = await renderAuth()

    expect(auth.current.googleAuthEnabled).toBe(false)

    const result = await auth.current.signInWithGoogle()

    expect(result.error).toBe(GOOGLE_AUTH_DISABLED_MESSAGE)
    expect(supabaseMock.auth.signInWithOAuth).not.toHaveBeenCalled()
  })

  it('requests Google only when the feature is enabled', async () => {
    featureState.googleAuth = true
    const auth = await renderAuth()

    expect(auth.current.googleAuthEnabled).toBe(true)

    const result = await auth.current.signInWithGoogle()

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
    const result = await auth.current.signInWithGoogle()

    expect(result.error).toBe(GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE)
  })
})
