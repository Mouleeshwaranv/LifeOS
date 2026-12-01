import { AlertTriangle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '@/app/providers/AuthContext'
import { getSafeNextPath } from '@/app/providers/auth-redirects'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Spinner } from '@/components/ui/Spinner'

function readAuthError(search: string, hash: string): string | null {
  const query = new URLSearchParams(search)
  const queryError = query.get('error_description') ?? query.get('error')
  if (queryError) return queryError

  const fragment = new URLSearchParams(hash.replace(/^#/, ''))
  return fragment.get('error_description') ?? fragment.get('error')
}

/**
 * Landing route for email links and OAuth callbacks. Supabase can return a
 * `token_hash` (custom templates), a PKCE `code`, or `#access_token` tokens.
 * All three are exchanged here, then the user is sent to the `next` path.
 */
export function AuthCallbackPage() {
  const { confirmEmail } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)
  const started = useRef(false)

  // Errors that Supabase puts in the URL are derived during render instead of
  // being copied into state inside an effect.
  const authError = readAuthError(location.search, location.hash)
  const displayError = authError ?? error

  useEffect(() => {
    // React StrictMode runs effects twice in development. OTP tokens are
    // single-use, so the exchange must happen exactly once.
    if (started.current) return
    started.current = true

    if (authError) return

    const params = new URLSearchParams(location.search)
    const type = params.get('type')
    const next = getSafeNextPath(
      params.get('next') ?? (type === 'recovery' ? '/reset-password' : null),
    )

    void confirmEmail({
      tokenHash: params.get('token_hash'),
      type,
      code: params.get('code'),
    }).then((result) => {
      if (result.error) {
        setError(result.error)
        return
      }

      navigate(next, { replace: true })
    })
  }, [authError, confirmEmail, location.hash, location.search, navigate])

  if (displayError) {
    return (
      <div className="relative grid min-h-dvh place-items-center px-4">
        <div aria-hidden="true" className="aurora pointer-events-none fixed inset-0" />
        <GlassPanel variant="strong" padding="lg" className="relative w-full max-w-md">
          <span className="border-danger/30 bg-danger/10 text-danger grid h-11 w-11 place-items-center rounded-xl border">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="font-display text-ink mt-4 text-xl font-semibold">
            We couldn&apos;t confirm that link
          </h1>
          <p className="text-muted mt-2 text-sm">
            The link may have expired or already been used. Request a new one and try again.
          </p>
          <p
            role="alert"
            className="border-danger/30 bg-danger/10 text-danger mt-4 rounded-xl border px-3 py-2 text-sm"
          >
            {displayError}
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-sm">
            <Link
              to="/login"
              className="text-neon-cyan focus-visible:ring-neon-cyan/70 rounded-xl hover:underline focus-visible:ring-2 focus-visible:outline-none"
            >
              Back to sign in
            </Link>
            <span className="text-faint" aria-hidden="true">
              ·
            </span>
            <Link
              to="/signup"
              className="text-muted hover:text-ink focus-visible:ring-neon-cyan/70 rounded-xl focus-visible:ring-2 focus-visible:outline-none"
            >
              Create an account
            </Link>
          </div>
        </GlassPanel>
      </div>
    )
  }

  return (
    <div className="relative grid min-h-dvh place-items-center px-4">
      <div aria-hidden="true" className="aurora pointer-events-none fixed inset-0" />
      <GlassPanel variant="strong" padding="lg" className="relative w-full max-w-md text-center">
        <Spinner className="justify-center" label="Confirming your email" />
        <h1 className="font-display text-ink mt-4 text-xl font-semibold">Confirming your email…</h1>
        <p className="text-muted mt-2 text-sm">One moment while we secure your session.</p>
      </GlassPanel>
    </div>
  )
}
