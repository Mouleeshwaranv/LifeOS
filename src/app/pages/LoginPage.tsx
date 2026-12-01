import { Globe2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'

import { AuthLayout } from '@/app/layouts/AuthLayout'
import { useAuth } from '@/app/providers/AuthContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

interface LocationState {
  from?: string
}

export function LoginPage() {
  const { session, googleAuthEnabled, signInWithPassword, signInWithGoogle } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  const from = (location.state as LocationState | null)?.from ?? '/dashboard'

  if (session) {
    return <Navigate to={from} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    const result = await signInWithPassword(email, password)
    setIsSubmitting(false)

    if (result.error) {
      setError(result.error)
      return
    }

    navigate(from, { replace: true })
  }

  async function handleGoogle() {
    setError(null)
    setIsGoogleLoading(true)
    const result = await signInWithGoogle()
    setIsGoogleLoading(false)

    if (result.error) {
      setError(result.error)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to continue building momentum."
      footer={
        <p className="text-muted text-center text-sm">
          New to LIFEOS?{' '}
          <Link to="/signup" className="text-neon-cyan hover:underline">
            Create an account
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
        <Input
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-muted hover:text-neon-cyan focus-visible:ring-neon-cyan/70 rounded-xl text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            Forgot password?
          </Link>
        </div>

        {error ? (
          <div
            role="alert"
            className="border-danger/30 bg-danger/10 text-danger rounded-xl border px-3 py-2 text-sm"
          >
            {error}
          </div>
        ) : null}

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Sign in
        </Button>
      </form>

      {googleAuthEnabled ? (
        <>
          <div className="my-5 flex items-center gap-3">
            <span className="bg-line h-px flex-1" />
            <span className="text-faint text-[10px] tracking-[0.22em] uppercase">or</span>
            <span className="bg-line h-px flex-1" />
          </div>

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => void handleGoogle()}
            isLoading={isGoogleLoading}
          >
            <Globe2 className="h-4 w-4" aria-hidden="true" />
            Continue with Google
          </Button>
        </>
      ) : null}
    </AuthLayout>
  )
}
