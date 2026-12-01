import { Spinner } from '@/components/ui/Spinner'

export interface FullScreenLoaderProps {
  label?: string
}

export function FullScreenLoader({ label = 'Loading LIFEOS' }: FullScreenLoaderProps) {
  return (
    <div className="grid min-h-dvh place-items-center px-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="border-neon-purple/30 bg-neon-purple/10 neon-ring relative grid h-16 w-16 place-items-center rounded-2xl border">
          <span className="font-display text-ink text-lg font-semibold">L</span>
        </div>
        <Spinner label={label} />
        <p className="text-muted text-sm">{label}…</p>
      </div>
    </div>
  )
}
