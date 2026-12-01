import { MailCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { AuthLayout } from '@/app/layouts/AuthLayout'
import { useAuth } from '@/app/providers/AuthContext'
import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Input } from '@/components/ui/Input'

export function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSent, setIsSent] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    const result = await requestPasswordReset(email)
    setIsSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    setIsSent(true)
  }

  if (isSent) {
    return (
      <AuthLayout
        title="Check your inbox"
        subtitle="We sent a password reset link to your email."
        footer={
          <p className="text-muted text-center text-sm">
            Remembered it?{' '}
            <Link to="/login" className="text-neon-cyan hover:underline">
              Back to sign in
            </Link>
          </p>
        }
      >
        <GlassPanel variant="subtle" padding="md" className="text-center">
          <MailCheck className="text-neon-cyan mx-auto h-10 w-10" aria-hidden="true" />
          <p className="text-muted mt-4 text-sm">
            Open the link sent to <span className="text-ink">{email}</span> to choose a new
            password.
          </p>
          <p className="text-faint mt-2 text-xs">
            The link expires after a short time. Check spam if it does not arrive.
          </p>
        </GlassPanel>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We'll email you a secure link to choose a new one."
      footer={
        <p className="text-muted text-center text-sm">
          Remembered it?{' '}
          <Link to="/login" className="text-neon-cyan hover:underline">
            Back to sign in
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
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

        {error ? (
          <div
            role="alert"
            className="border-danger/30 bg-danger/10 text-danger rounded-xl border px-3 py-2 text-sm"
          >
            {error}
          </div>
        ) : null}

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Send reset link
        </Button>
      </form>
    </AuthLayout>
  )
}
