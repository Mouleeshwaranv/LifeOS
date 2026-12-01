import type { EmailOtpType } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { features } from '@/config/features'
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

  const loadProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      console.error('[auth] Unable to load profile:', error.message)
      setProfile(null)
      return
    }

    setProfile(data)
  }, [])

  useEffect(() => {
    let active = true

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        setSession(data.session)
        // The session is enough to render the shell. The profile enriches it in the
        // background so a slow or unreachable database never blocks the interface.
        setIsLoading(false)

        if (data.session?.user) {
          void loadProfile(data.session.user.id)
        }
      })
      .catch((error: unknown) => {
        console.error('[auth] Unable to restore session:', error)
        if (active) setIsLoading(false)
      })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)

      if (nextSession?.user) {
        void loadProfile(nextSession.user.id)
      } else {
        setProfile(null)
        queryClient.clear()
      }
    })

    return () => {
      active = false
      subscription.subscription.unsubscribe()
    }
  }, [loadProfile, queryClient])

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
      setProfile(null)
      queryClient.clear()
    }
    return { error: error?.message ?? null }
  }, [queryClient])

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
