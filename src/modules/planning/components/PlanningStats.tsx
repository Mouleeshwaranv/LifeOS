import { CalendarDays, CheckCircle2, Clock, TrendingUp } from 'lucide-react'

import { StatCard } from '@/components/ui/StatCard'

import type { PlanningSummary } from '../stats'

export interface PlanningStatsProps {
  summary: PlanningSummary
}

export function PlanningStats({ summary }: PlanningStatsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Active plans"
        value={summary.activePlans}
        hint="Planned or in progress"
        icon={CalendarDays}
        accent="purple"
      />
      <StatCard
        label="Due this week"
        value={summary.dueThisWeek}
        hint="By the end of this week"
        icon={Clock}
        accent="cyan"
      />
      <StatCard
        label="Completed activities"
        value={summary.completedItems}
        hint={`${summary.totalItems} total · ${summary.overdueItems} overdue`}
        icon={CheckCircle2}
        accent="lime"
      />
      <StatCard
        label="Completion rate"
        value={`${summary.completionRate}%`}
        hint={`${summary.completedItems} of ${summary.totalItems} done`}
        icon={TrendingUp}
        accent="magenta"
      />
    </div>
  )
}
