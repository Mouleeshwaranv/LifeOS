import { Flame, Trophy, Zap } from 'lucide-react'

import { StatCard } from '@/components/ui/StatCard'

import type { UserStats } from '../types'
import { XP_PER_LEVEL } from '../xp'

export interface GamificationCardsProps {
  stats: UserStats | null
  isLoading: boolean
  isError: boolean
}

function pluralDays(value: number): string {
  return `${value} ${value === 1 ? 'day' : 'days'}`
}

export function GamificationCards({ stats, isLoading, isError }: GamificationCardsProps) {
  const unavailableHint = isLoading
    ? 'Loading stats…'
    : isError
      ? 'Stats unavailable'
      : 'No stats yet'

  return (
    <>
      <StatCard
        label="Level"
        value={stats ? stats.level : '—'}
        hint={stats ? `Next level at ${stats.level * XP_PER_LEVEL} XP` : unavailableHint}
        icon={Trophy}
        accent="purple"
      />
      <StatCard
        label="Total XP"
        value={stats ? stats.total_xp : '—'}
        hint={stats ? 'Lifetime XP earned' : unavailableHint}
        icon={Zap}
        accent="cyan"
      />
      <StatCard
        label="Current streak"
        value={stats ? pluralDays(stats.current_streak) : '—'}
        hint={stats ? `Longest ${pluralDays(stats.longest_streak)}` : unavailableHint}
        icon={Flame}
        accent="magenta"
      />
    </>
  )
}
