import type { LucideIcon } from 'lucide-react'

import { GlassPanel } from '@/components/ui/GlassPanel'
import { cn } from '@/lib/utils/cn'

export interface StatCardProps {
  label: string
  value: string | number
  hint?: string
  icon: LucideIcon
  accent?: 'purple' | 'cyan' | 'magenta' | 'lime'
  className?: string
}

const accentClass = {
  purple: 'border-neon-purple/30 bg-neon-purple/10 text-neon-purple',
  cyan: 'border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan',
  magenta: 'border-neon-magenta/30 bg-neon-magenta/10 text-neon-magenta',
  lime: 'border-neon-lime/30 bg-neon-lime/10 text-neon-lime',
} as const

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'purple',
  className,
}: StatCardProps) {
  return (
    <GlassPanel padding="sm" className={cn('relative overflow-hidden', className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-faint text-[11px] tracking-[0.2em] uppercase">{label}</p>
          <p className="font-display text-ink mt-2 text-2xl font-semibold">{value}</p>
          {hint ? <p className="text-muted mt-1 truncate text-xs">{hint}</p> : null}
        </div>
        <span
          className={cn(
            'grid h-9 w-9 shrink-0 place-items-center rounded-xl border',
            accentClass[accent],
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
    </GlassPanel>
  )
}
