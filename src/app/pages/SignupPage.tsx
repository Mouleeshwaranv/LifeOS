import { MailCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { AuthLayout } from '@/app/layouts/AuthLayout'
import { useAuth } from '@/app/providers/AuthContext'
import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Input } from '@/components/ui/Input'

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,32}$/

export function SignupPage() {
  const { session, signUp, resendConfirmation } = useAuth()
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [resendError, setResendError] = useState<string | null>(null)
  const [resendStatus, setResendStatus] = useState<'idle' | 'sent'>('idle')

  if (session) {
    return <Navigate to="/dashboard" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const nextFieldErrors: { username?: string; password?: string } = {}
    if (!USERNAME_PATTERN.test(username)) {
      nextFieldErrors.username = 'Use 3–32 letters, numbers or underscores.'
    }
    if (password.length < 8) {
      nextFieldErrors.password = 'Use at least 8 characters.'
    }

    setFieldErrors(nextFieldErrors)
    if (Object.keys(nextFieldErrors).length > 0) return

    setIsSubmitting(true)
    const result = await signUp({ email, password, username, displayName })
    setIsSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    if (result.needsEmailConfirmation) {
      setNeedsConfirmation(true)
      return
    }

    navigate('/dashboard', { replace: true })
  }

  async function handleResend() {
    setResendError(null)
    setIsResending(true)

    const result = await resendConfirmation(email)
    setIsResending(false)

    if (result.error) {
      setResendError(result.error)
      return
    }

    setResendStatus('sent')
  }

  if (needsConfirmation) {
    return (
      <AuthLayout
        title="Check your inbox"
        subtitle="Confirm your email to activate your LifeOS account."
        footer={
          <p className="text-muted text-center text-sm">
            Already confirmed?{' '}
            <Link to="/login" className="text-neon-cyan hover:underline">
              Sign in
            </Link>
          </p>
        }
      >
        <GlassPanel variant="subtle" padding="md" className="text-center">
          <MailCheck className="text-neon-cyan mx-auto h-10 w-10" aria-hidden="true" />
          <p className="text-muted mt-4 text-sm">
            We sent a confirmation link to <span className="text-ink">{email}</span>.
          </p>

          <Button
            variant="secondary"
            size="sm"
            className="mt-4"
            onClick={() => void handleResend()}
            isLoading={isResending}
          >
            Resend confirmation email
          </Button>

          {resendStatus === 'sent' ? (
            <p role="status" className="text-success mt-3 text-xs">
              Sent again. Check your inbox.
            </p>
          ) : null}

          {resendError ? (
            <p role="alert" className="text-danger mt-3 text-xs">
              {resendError}
            </p>
          ) : null}
        </GlassPanel>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Create your LifeOS"
      subtitle="One account for every part of your life."
      footer={
        <p className="text-muted text-center text-sm">
          Already have an account?{' '}
          <Link to="/login" className="text-neon-cyan hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <Input
          label="Display name"
          name="displayName"
          autoComplete="name"
          placeholder="Your name"
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
        />
        <Input
          label="Username"
          name="username"
          autoComplete="username"
          placeholder="lifeos_explorer"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          error={fieldErrors.username}
          hint="3–32 letters, numbers or underscores."
          required
        />
        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <Input
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          placeholder="••••••••"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors.password}
          hint="At least 8 characters."
          required
        />

        {error ? (
          <div
            role="alert"
            className="border-danger/30 bg-danger/10 text-danger rounded-xl border px-3 py-2 text-sm"
          >
            {error}
          </div>
        ) : null}

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  )
}
