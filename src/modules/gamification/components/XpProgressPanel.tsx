import { AlertTriangle, Zap } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { ProgressBar } from '@/components/ui/ProgressBar'

import type { UserStats } from '../types'
import { XP_PER_LEVEL, xpProgressFor } from '../xp'

export interface XpProgressPanelProps {
  stats: UserStats | null
  isLoading: boolean
  isError: boolean
  onRetry?: () => void
}

export function XpProgressPanel({ stats, isLoading, isError, onRetry }: XpProgressPanelProps) {
  if (isLoading) {
    return (
      <GlassPanel padding="md" aria-busy="true" aria-label="Loading XP progress">
        <div className="flex items-center gap-3">
          <span className="border-neon-cyan/20 bg-neon-cyan/5 text-neon-cyan grid h-9 w-9 shrink-0 place-items-center rounded-xl border">
            <Zap className="h-4 w-4 animate-pulse" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="bg-elevated h-3 w-32 animate-pulse rounded" />
            <div className="bg-elevated/70 h-2 w-full max-w-sm animate-pulse rounded" />
          </div>
        </div>
        <span className="sr-only">Loading XP progress…</span>
      </GlassPanel>
    )
  }

  if (isError) {
    return (
      <GlassPanel padding="md" className="border-danger/30">
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="text-danger mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-ink text-sm font-medium">Could not load gamification stats</p>
              <p className="text-muted mt-0.5 text-xs">
                Your XP is safe in the database. Try again to refresh the dashboard.
              </p>
            </div>
          </div>
          {onRetry ? (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Try again
            </Button>
          ) : null}
        </div>
      </GlassPanel>
    )
  }

  if (!stats) {
    return (
      <GlassPanel padding="md" className="border-neon-cyan/20">
        <div className="flex items-start gap-3">
          <span className="border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan grid h-9 w-9 shrink-0 place-items-center rounded-xl border">
            <Zap className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-ink text-sm font-medium">No gamification stats yet</p>
            <p className="text-muted mt-0.5 text-xs">
              Complete a task to earn your first XP and start your streak.
            </p>
          </div>
        </div>
      </GlassPanel>
    )
  }

  const progress = xpProgressFor(stats.total_xp, stats.level)
  const nextLevelXp = stats.level * XP_PER_LEVEL
  const remaining = progress.needed - progress.intoLevel

  return (
    <GlassPanel padding="md" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="bg-neon-purple/15 pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full blur-3xl"
      />
      <div className="relative space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-faint text-[10px] tracking-[0.22em] uppercase">Level progress</p>
            <p className="text-ink font-display mt-0.5 text-lg font-semibold">
              Level {stats.level}
            </p>
          </div>
          <p className="text-muted text-sm">
            {progress.intoLevel} / {progress.needed} XP
          </p>
        </div>

        <ProgressBar value={progress.percent} label={`Level ${stats.level} XP progress`} />

        <div className="text-faint flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>
            {progress.percent}% to level {stats.level + 1}
          </span>
          <span>
            {remaining} XP to level {stats.level + 1} · next at {nextLevelXp} XP
          </span>
        </div>

        {!progress.isConsistent ? (
          <p
            role="status"
            className="border-warning/30 bg-warning/10 text-warning flex items-start gap-2 rounded-xl border px-3 py-2 text-xs"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Stored level {stats.level} does not match total XP (expected level{' '}
            {progress.expectedLevel}). Showing the database values unchanged.
          </p>
        ) : null}
      </div>
    </GlassPanel>
  )
}
