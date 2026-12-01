import type { EmailOtpType, Session, User } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'

import type { Tables } from '@/lib/supabase/types.gen'

export type Profile = Tables<'profiles'>

export interface SignUpInput {
  email: string
  password: string
  username: string
  displayName?: string
}

export interface ConfirmEmailInput {
  /** Present when the email template links with `{{ .TokenHash }}`. */
  tokenHash?: string | null
  /** One of Supabase's EmailOtpType values, normally `signup` or `recovery`. */
  type?: EmailOtpType | string | null
  /** Present when the PKCE flow returns `?code=` to the app. */
  code?: string | null
}

export interface AuthResult {
  error: string | null
}

export interface SignUpResult extends AuthResult {
  needsEmailConfirmation: boolean
}

export interface AuthContextValue {
  session: Session | null
  user: User | null
  profile: Profile | null
  isLoading: boolean
  /**
   * Whether the Google OAuth button should be offered. It is false unless
   * VITE_ENABLE_GOOGLE_AUTH is true, so the app never asks Supabase for a
   * provider the project may not have configured.
   */
  googleAuthEnabled: boolean
  signInWithPassword: (email: string, password: string) => Promise<AuthResult>
  signUp: (input: SignUpInput) => Promise<SignUpResult>
  resendConfirmation: (email: string) => Promise<AuthResult>
  signInWithGoogle: () => Promise<AuthResult>
  requestPasswordReset: (email: string) => Promise<AuthResult>
  updatePassword: (password: string) => Promise<AuthResult>
  /**
   * Exchanges the credentials in an email link for a session. Supports
   * `token_hash`, PKCE `code` and implicit `#access_token` responses.
   */
  confirmEmail: (input: ConfirmEmailInput) => Promise<AuthResult>
  signOut: () => Promise<AuthResult>
  refreshProfile: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
