import { CheckCircle2, Clock, ListChecks, Play, Zap } from 'lucide-react'

import { StatCard } from '@/components/ui/StatCard'

import type { TaskSummary } from '../presentation'

export interface TaskStatsProps {
  summary: TaskSummary
  totalXp?: number | null
  level?: number | null
  isStatsLoading?: boolean
  isStatsError?: boolean
}

export function TaskStats({
  summary,
  totalXp = null,
  level = null,
  isStatsLoading = false,
  isStatsError = false,
}: TaskStatsProps) {
  const xpHint = isStatsLoading
    ? 'Loading lifetime XP'
    : isStatsError
      ? 'Stats unavailable'
      : totalXp === null
        ? 'Complete a task to start'
        : level === null
          ? 'Lifetime XP'
          : `Level ${level}`

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <StatCard
        label="Total tasks"
        value={summary.total}
        hint={`${summary.overdue} overdue`}
        icon={ListChecks}
        accent="purple"
      />
      <StatCard
        label="Pending"
        value={summary.pending}
        hint="Ready to start"
        icon={Clock}
        accent="cyan"
      />
      <StatCard
        label="In progress"
        value={summary.in_progress}
        hint="Currently active"
        icon={Play}
        accent="magenta"
      />
      <StatCard
        label="Completed"
        value={summary.completed}
        hint="Finished tasks"
        icon={CheckCircle2}
        accent="lime"
      />
      <StatCard
        label="Total XP"
        value={totalXp ?? '—'}
        hint={xpHint}
        icon={Zap}
        accent="purple"
      />
    </div>
  )
}
