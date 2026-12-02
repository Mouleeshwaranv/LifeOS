import { m } from 'framer-motion'

import { Badge } from '@/components/ui/Badge'

import { endOfWeek, todayIso } from '../date-ranges'
import type { PlanItemInput, PlanItemPatch } from '../schemas'
import type { PlanWithItems } from '../types'
import { PlanCard } from './PlanCard'

export interface PlanListProps {
  plans: PlanWithItems[]
  onEdit: (plan: PlanWithItems) => void
  onDelete: (plan: PlanWithItems) => void
  onAddItem: (planId: string, input: PlanItemInput) => Promise<void>
  onUpdateItem: (itemId: string, patch: PlanItemPatch) => Promise<void>
  onDeleteItem: (itemId: string) => Promise<void>
}

export function PlanList({
  plans,
  onEdit,
  onDelete,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
}: PlanListProps) {
  const today = todayIso()
  const weekEnd = endOfWeek(today)

  const groups = [
    {
      key: 'today',
      label: 'Today',
      items: plans
        .filter((plan) => plan.starts_on <= today && plan.due_on >= today)
        .sort((a, b) => a.due_on.localeCompare(b.due_on)),
    },
    {
      key: 'week',
      label: 'Later this week',
      items: plans
        .filter((plan) => plan.starts_on > today && plan.starts_on <= weekEnd)
        .sort((a, b) => a.starts_on.localeCompare(b.starts_on)),
    },
    {
      key: 'later',
      label: 'Later',
      items: plans
        .filter((plan) => plan.starts_on > weekEnd)
        .sort((a, b) => a.starts_on.localeCompare(b.starts_on)),
    },
    {
      key: 'past',
      label: 'Past',
      items: plans
        .filter((plan) => plan.due_on < today)
        .sort((a, b) => b.due_on.localeCompare(a.due_on)),
    },
  ].filter((group) => group.items.length > 0)

  return (
    <div className="space-y-7">
      {groups.map((group, groupIndex) => (
        <section key={group.key} aria-labelledby={`plan-group-${group.key}`}>
          <div className="mb-3 flex items-center gap-2">
            <h2
              id={`plan-group-${group.key}`}
              className="font-display text-ink text-sm font-semibold"
            >
              {group.label}
            </h2>
            <Badge variant="outline" size="sm">
              {group.items.length}
            </Badge>
          </div>

          <div className="grid gap-3 xl:grid-cols-2">
            {group.items.map((plan, index) => (
              <m.div
                key={plan.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.25,
                  delay: Math.min((groupIndex * 3 + index) * 0.03, 0.25),
                }}
              >
                <PlanCard
                  plan={plan}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onAddItem={onAddItem}
                  onUpdateItem={onUpdateItem}
                  onDeleteItem={onDeleteItem}
                />
              </m.div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
