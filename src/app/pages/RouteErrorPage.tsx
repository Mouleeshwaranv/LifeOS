import { AlertTriangle, ArrowLeft, RotateCw } from 'lucide-react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom'

import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'

export function RouteErrorPage() {
  const error = useRouteError()

  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'An unexpected error occurred.'

  return (
    <div className="relative grid min-h-dvh place-items-center px-4">
      <div aria-hidden="true" className="aurora pointer-events-none fixed inset-0" />
      <GlassPanel variant="strong" padding="lg" className="relative w-full max-w-lg">
        <span className="border-danger/30 bg-danger/10 text-danger grid h-11 w-11 place-items-center rounded-xl border">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="font-display text-ink mt-4 text-xl font-semibold">
          Something broke in the matrix
        </h1>
        <p className="text-muted mt-2 text-sm">
          The route failed to render. Your data is safe; reload or return to the dashboard.
        </p>
        <pre className="border-line bg-abyss/70 text-danger/90 mt-4 max-h-40 overflow-auto rounded-xl border p-3 text-xs">
          {message}
        </pre>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => window.location.reload()}>
            <RotateCw className="h-4 w-4" aria-hidden="true" />
            Reload
          </Button>
          <Link
            to="/dashboard"
            className="border-line-strong text-ink hover:bg-neon-purple/10 focus-visible:ring-neon-cyan/70 inline-flex h-11 items-center gap-2 rounded-xl border px-5 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Dashboard
          </Link>
        </div>
      </GlassPanel>
    </div>
  )
}
