import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { AuthLayout } from '@/app/layouts/AuthLayout'
import { useAuth } from '@/app/providers/AuthContext'
import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Input } from '@/components/ui/Input'
import { Spinner } from '@/components/ui/Spinner'

export function ResetPasswordPage() {
  const { session, isLoading, updatePassword } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{
    password?: string
    confirmation?: string
  }>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUpdated, setIsUpdated] = useState(false)

  if (isLoading) {
    return (
      <AuthLayout title="Checking your link" subtitle="Verifying your recovery session.">
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <Spinner label="Checking your recovery link" />
          <p className="text-muted text-sm">One moment…</p>
        </div>
      </AuthLayout>
    )
  }

  if (!session) {
    return (
      <AuthLayout
        title="Link expired"
        subtitle="This password reset link is no longer valid."
        footer={
          <p className="text-muted text-center text-sm">
            <Link to="/login" className="text-neon-cyan hover:underline">
              Back to sign in
            </Link>
          </p>
        }
      >
        <GlassPanel variant="subtle" padding="md">
          <span className="border-warning/30 bg-warning/10 text-warning grid h-11 w-11 place-items-center rounded-xl border">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <p className="text-muted mt-4 text-sm">
            Reset links are single-use and expire quickly. Request a fresh link to continue.
          </p>
          <Link
            to="/forgot-password"
            className="text-neon-cyan mt-4 inline-flex text-sm hover:underline"
          >
            Request a new link
          </Link>
        </GlassPanel>
      </AuthLayout>
    )
  }

  if (isUpdated) {
    return (
      <AuthLayout
        title="Password updated"
        subtitle="Your new password is active."
        footer={
          <p className="text-muted text-center text-sm">
            <Link to="/login" className="text-neon-cyan hover:underline">
              Sign in with your new password
            </Link>
          </p>
        }
      >
        <GlassPanel variant="subtle" padding="md" className="text-center">
          <CheckCircle2 className="text-success mx-auto h-10 w-10" aria-hidden="true" />
          <p className="text-muted mt-4 text-sm">
            You are still signed in on this device. Continue to your dashboard whenever you are
            ready.
          </p>
          <Button className="mt-5 w-full" onClick={() => navigate('/dashboard', { replace: true })}>
            Go to dashboard
          </Button>
        </GlassPanel>
      </AuthLayout>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const nextFieldErrors: { password?: string; confirmation?: string } = {}
    if (password.length < 8) {
      nextFieldErrors.password = 'Use at least 8 characters.'
    }
    if (confirmation !== password) {
      nextFieldErrors.confirmation = 'Passwords do not match.'
    }

    setFieldErrors(nextFieldErrors)
    if (Object.keys(nextFieldErrors).length > 0) return

    setIsSubmitting(true)
    const result = await updatePassword(password)
    setIsSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    setIsUpdated(true)
  }

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Use at least 8 characters. You will stay signed in."
      footer={
        <p className="text-muted text-center text-sm">
          <Link to="/login" className="text-neon-cyan hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <Input
          label="New password"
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
        <Input
          label="Confirm new password"
          type="password"
          name="confirmation"
          autoComplete="new-password"
          placeholder="••••••••"
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          error={fieldErrors.confirmation}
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
          Update password
        </Button>
      </form>
    </AuthLayout>
  )
}
