import { AlertTriangle, RotateCw } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'

export interface ConfigErrorPageProps {
  message: string
}

export function ConfigErrorPage({ message }: ConfigErrorPageProps) {
  return (
    <div className="relative grid min-h-dvh place-items-center px-4 py-10">
      <div aria-hidden="true" className="aurora pointer-events-none fixed inset-0" />
      <GlassPanel variant="strong" padding="lg" className="relative w-full max-w-2xl">
        <span className="border-warning/30 bg-warning/10 text-warning grid h-11 w-11 place-items-center rounded-xl border">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="font-display text-ink mt-4 text-2xl font-semibold">
          Configuration required
        </h1>
        <p className="text-muted mt-2 text-sm">
          LIFEOS validates its public environment at boot. Create a local environment file with your
          Supabase project values, then reload.
        </p>

        <ol className="text-muted mt-5 space-y-3 text-sm">
          <li>
            1. Copy <code className="text-ink rounded bg-white/5 px-1.5 py-0.5">.env.example</code>{' '}
            to <code className="text-ink rounded bg-white/5 px-1.5 py-0.5">.env.local</code>.
          </li>
          <li>
            2. Set <code className="text-ink">VITE_SUPABASE_URL</code> and{' '}
            <code className="text-ink">VITE_SUPABASE_ANON_KEY</code> from your Supabase project.
          </li>
          <li>3. Restart the dev server.</li>
        </ol>

        <pre className="border-line bg-abyss/70 text-danger/90 mt-5 max-h-48 overflow-auto rounded-xl border p-3 text-xs whitespace-pre-wrap">
          {message}
        </pre>

        <Button className="mt-5" variant="secondary" onClick={() => window.location.reload()}>
          <RotateCw className="h-4 w-4" aria-hidden="true" />
          Reload
        </Button>
      </GlassPanel>
    </div>
  )
}
