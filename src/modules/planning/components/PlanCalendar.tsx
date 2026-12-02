import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils/cn'

import {
  addMonths,
  formatLongDate,
  getWeekdayLabels,
  monthGrid,
  monthLabel,
  parseIsoDate,
  todayIso,
} from '../date-ranges'
import type { PlanStatus, PlanWithItems } from '../types'

export interface PlanCalendarProps {
  plans: PlanWithItems[]
  onCreate: (iso: string) => void
  onOpen: (plan: PlanWithItems) => void
}

const chipClass: Record<PlanStatus, string> = {
  planned: 'border-neon-purple/30 bg-neon-purple/10 text-neon-purple',
  in_progress: 'border-neon-cyan/30 bg-neon-cyan/10 text-neon-cyan',
  completed: 'border-success/30 bg-success/10 text-success',
  cancelled: 'border-line bg-white/5 text-faint line-through',
}

const weekdayLabels = getWeekdayLabels()

export function PlanCalendar({ plans, onCreate, onOpen }: PlanCalendarProps) {
  const [anchor, setAnchor] = useState(todayIso())
  const cells = monthGrid(anchor)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-ink text-base font-semibold" aria-live="polite">
          {monthLabel(anchor)}
        </h2>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setAnchor((value) => addMonths(value, -1))}
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setAnchor(todayIso())}>
            Today
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setAnchor((value) => addMonths(value, 1))}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[680px]">
          <div className="grid grid-cols-7 gap-1" aria-hidden="true">
            {weekdayLabels.map((label) => (
              <div
                key={label}
                className="text-faint py-1 text-center text-[10px] font-medium tracking-[0.18em] uppercase"
              >
                {label}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const dayPlans = plans.filter(
                (plan) => plan.starts_on <= cell.iso && plan.due_on >= cell.iso,
              )
              const dayNumber = parseIsoDate(cell.iso).getDate()

              return (
                <div
                  key={cell.iso}
                  className={cn(
                    'min-h-24 rounded-xl border p-1.5 transition-colors',
                    cell.inMonth ? 'border-line bg-white/[0.02]' : 'border-transparent opacity-45',
                    cell.isToday && 'border-neon-cyan/40 bg-neon-cyan/5',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onCreate(cell.iso)}
                    aria-label={`Create a plan on ${formatLongDate(cell.iso)}`}
                    className={cn(
                      'grid h-6 w-6 place-items-center rounded-md text-xs tabular-nums transition-colors',
                      'focus-visible:ring-neon-cyan/70 hover:bg-white/10 focus-visible:ring-2 focus-visible:outline-none',
                      cell.isToday ? 'text-neon-cyan font-semibold' : 'text-faint hover:text-ink',
                    )}
                  >
                    {dayNumber}
                  </button>

                  <div className="mt-1 space-y-1">
                    {dayPlans.slice(0, 2).map((plan) => (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => onOpen(plan)}
                        title={`${plan.title} · ${plan.status}`}
                        className={cn(
                          'block w-full truncate rounded-md border px-1.5 py-0.5 text-left text-[10px] leading-tight transition-[filter]',
                          'focus-visible:ring-neon-cyan/70 hover:brightness-125 focus-visible:ring-2 focus-visible:outline-none',
                          chipClass[plan.status],
                        )}
                      >
                        {plan.title}
                      </button>
                    ))}
                    {dayPlans.length > 2 ? (
                      <span className="text-faint block pl-1 text-[10px]">
                        +{dayPlans.length - 2} more
                      </span>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <p className="text-faint text-xs">
        Select a day to start a plan, or select a plan to edit it. Plans appear on every day they
        cover.
      </p>
    </div>
  )
}
