import { ArrowLeft, Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

import { GlassPanel } from '@/components/ui/GlassPanel'

export function NotFoundPage() {
  return (
    <div className="relative grid min-h-dvh place-items-center px-4">
      <div aria-hidden="true" className="aurora pointer-events-none fixed inset-0" />
      <GlassPanel variant="strong" padding="lg" className="relative w-full max-w-md text-center">
        <span className="border-neon-purple/30 bg-neon-purple/10 text-neon-purple mx-auto grid h-12 w-12 place-items-center rounded-2xl border">
          <Compass className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="font-display neon-text mt-5 text-5xl font-semibold">404</p>
        <h1 className="font-display text-ink mt-2 text-xl font-semibold">Lost in the system</h1>
        <p className="text-muted mt-2 text-sm">
          This route does not exist yet. It may arrive in a later phase.
        </p>
        <Link
          to="/dashboard"
          className="border-line-strong text-ink hover:bg-neon-purple/10 focus-visible:ring-neon-cyan/70 mt-6 inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to dashboard
        </Link>
      </GlassPanel>
    </div>
  )
}
