import type { EmailOtpType, Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { features } from '@/config/features'
import { clearPrivateQueryCache } from '@/lib/query/private-cache'
import { supabase } from '@/lib/supabase/client'

import { GOOGLE_AUTH_DISABLED_MESSAGE, mapGoogleAuthError } from './auth-errors'
import { getAuthRedirectUrl } from './auth-redirects'
import {
  AuthContext,
  type AuthContextValue,
  type AuthResult,
  type ConfirmEmailInput,
  type Profile,
  type SignUpInput,
  type SignUpResult,
} from './AuthContext'

const EMAIL_OTP_TYPES: readonly string[] = [
  'signup',
  'invite',
  'magiclink',
  'recovery',
  'email_change',
  'email',
]

function toEmailOtpType(value: string | null | undefined): EmailOtpType | null {
  if (!value || !EMAIL_OTP_TYPES.includes(value)) return null
  return value as EmailOtpType
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<AuthContextValue['session']>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const sessionGenerationRef = useRef(0)
  const currentUserIdRef = useRef<string | null>(null)
  const profileRequestIdRef = useRef(0)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const loadProfile = useCallback(async (userId: string) => {
    // A stale caller from a previous identity must not start a request or
    // invalidate the request-ID sequence for the current identity.
    if (currentUserIdRef.current !== userId) return

    const requestId = ++profileRequestIdRef.current

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    // Ignore an unmounted provider, a previous identity, or an older request
    // for the same identity.
    if (!mountedRef.current) return
    if (currentUserIdRef.current !== userId) return
    if (profileRequestIdRef.current !== requestId) return

    if (error) {
      console.error('[auth] Unable to load profile:', error.message)
      setProfile(null)
      return
    }

    setProfile(data)
  }, [])

  const applySession = useCallback(
    (nextSession: Session | null, source: 'initial' | 'event') => {
      if (source === 'event') {
        sessionGenerationRef.current += 1
      }

      const nextUserId = nextSession?.user?.id ?? null
      const userChanged = currentUserIdRef.current !== nextUserId

      if (userChanged) {
        currentUserIdRef.current = nextUserId

        // Invalidate any profile response that belongs to the previous identity.
        profileRequestIdRef.current += 1

        setProfile(null)
        clearPrivateQueryCache(queryClient)
      }

      setSession(nextSession)
      setIsLoading(false)
    },
    [queryClient],
  )

  useEffect(() => {
    let active = true
    const generationAtStart = sessionGenerationRef.current

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return

        // A newer auth event or explicit reset already won.
        if (sessionGenerationRef.current !== generationAtStart) return

        applySession(data.session, 'initial')
      })
      .catch((error: unknown) => {
        console.error('[auth] Unable to restore session:', error)
        if (active) setIsLoading(false)
      })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      // Keep this callback synchronous. Profile loading runs in its own effect.
      applySession(nextSession, 'event')
    })

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [applySession])

  const sessionUserId = session?.user?.id ?? null

  useEffect(() => {
    if (!sessionUserId) return

    // Profile loading is asynchronous. Schedule it as a microtask so the effect
    // body itself never sets state synchronously.
    let cancelled = false
    void Promise.resolve().then(() => {
      if (cancelled) return
      return loadProfile(sessionUserId)
    })

    return () => {
      cancelled = true
    }
  }, [loadProfile, sessionUserId])

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      return { error: error?.message ?? null }
    },
    [],
  )

  const signUp = useCallback(async (input: SignUpInput): Promise<SignUpResult> => {
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          username: input.username,
          full_name: input.displayName ?? input.username,
        },
        // Send confirmation links back through the auth callback route so the
        // token is processed by the app before landing on the dashboard.
        emailRedirectTo: getAuthRedirectUrl(),
      },
    })

    return {
      error: error?.message ?? null,
      needsEmailConfirmation: Boolean(data.user && !data.session),
    }
  }, [])

  const resendConfirmation = useCallback(async (email: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: getAuthRedirectUrl() },
    })
    return { error: error?.message ?? null }
  }, [])

  const signInWithGoogle = useCallback(async (): Promise<AuthResult> => {
    // Never ask Supabase for a provider that this build has not opted into.
    // Calling signInWithOAuth while the provider is disabled produces a raw
    // 400 ("Unsupported provider: provider is not enabled").
    if (!features.googleAuth) {
      return { error: GOOGLE_AUTH_DISABLED_MESSAGE }
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getAuthRedirectUrl(),
      },
    })

    return { error: error ? mapGoogleAuthError(error.message) : null }
  }, [])

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: getAuthRedirectUrl('/reset-password'),
    })
    return { error: error?.message ?? null }
  }, [])

  const updatePassword = useCallback(async (password: string): Promise<AuthResult> => {
    const { error } = await supabase.auth.updateUser({ password })
    return { error: error?.message ?? null }
  }, [])

  const confirmEmail = useCallback(
    async ({ tokenHash, type, code }: ConfirmEmailInput): Promise<AuthResult> => {
      // Preferred path: the email template links with {{ .TokenHash }}. This
      // works even when the link is opened in a different browser because no
      // PKCE verifier is required.
      const otpType = toEmailOtpType(type)
      if (tokenHash && otpType) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: otpType,
        })
        return { error: error?.message ?? null }
      }

      // PKCE flow: Supabase returns ?code= to the redirect URL.
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        return { error: error?.message ?? null }
      }

      // Implicit flow: Supabase returns #access_token=... in the URL hash.
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
      const accessToken = hash.get('access_token')
      const refreshToken = hash.get('refresh_token')

      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        })
        return { error: error?.message ?? null }
      }

      const { data, error } = await supabase.auth.getSession()
      if (error) return { error: error.message }

      return {
        error: data.session ? null : 'This confirmation link is invalid or has expired.',
      }
    },
    [],
  )

  const signOut = useCallback(async (): Promise<AuthResult> => {
    const { error } = await supabase.auth.signOut()
    if (!error) {
      // Reset immediately instead of waiting for SIGNED_OUT. This also advances
      // the generation so an older getSession() result cannot resurrect A.
      applySession(null, 'event')
    }
    return { error: error?.message ?? null }
  }, [applySession])

  const refreshProfile = useCallback(async () => {
    if (session?.user) {
      await loadProfile(session.user.id)
    }
  }, [loadProfile, session])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      isLoading,
      googleAuthEnabled: features.googleAuth,
      signInWithPassword,
      signUp,
      resendConfirmation,
      signInWithGoogle,
      requestPasswordReset,
      updatePassword,
      confirmEmail,
      signOut,
      refreshProfile,
    }),
    [
      session,
      profile,
      isLoading,
      signInWithPassword,
      signUp,
      resendConfirmation,
      signInWithGoogle,
      requestPasswordReset,
      updatePassword,
      confirmEmail,
      signOut,
      refreshProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
