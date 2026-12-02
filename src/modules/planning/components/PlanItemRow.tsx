import { ArrowUpRight, CalendarDays, Trash2 } from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/utils/cn'

import { formatDate } from '../date-ranges'
import { priorityDotClass, statusBadgeVariant } from '../presentation'
import {
  itemKindLabels,
  planStatuses,
  priorityLabels,
  statusLabels,
  type PlanItem,
  type PlanStatus,
} from '../types'

export interface PlanItemRowProps {
  item: PlanItem
  today: string
  onStatusChange: (status: PlanStatus) => void
  onDelete: () => void
}

export function PlanItemRow({ item, today, onStatusChange, onDelete }: PlanItemRowProps) {
  const isDone = item.status === 'completed'
  const isCancelled = item.status === 'cancelled'
  const isOverdue = item.due_on !== null && item.due_on < today && !isDone && !isCancelled

  return (
    <li className="border-line bg-void/40 flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2.5">
      <span className="text-faint shrink-0" aria-hidden="true">
        <ArrowUpRight className="h-3.5 w-3.5" />
      </span>

      <span
        className={cn(
          'text-ink min-w-0 flex-1 text-sm',
          (isDone || isCancelled) && 'text-faint line-through',
        )}
      >
        {item.title}
      </span>

      <Badge variant="outline" size="sm">
        {itemKindLabels[item.kind]}
      </Badge>

      <span
        className={cn('h-1.5 w-1.5 shrink-0 rounded-full', priorityDotClass[item.priority])}
        title={`${priorityLabels[item.priority]} priority`}
        aria-label={`${priorityLabels[item.priority]} priority`}
      />

      {item.due_on ? (
        <span
          className={cn(
            'inline-flex items-center gap-1 text-xs',
            isOverdue ? 'text-danger' : 'text-faint',
          )}
        >
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {formatDate(item.due_on)}
        </span>
      ) : null}

      <label className="sr-only" htmlFor={`item-status-${item.id}`}>
        Status for {item.title}
      </label>
      <select
        id={`item-status-${item.id}`}
        value={item.status}
        onChange={(event) => onStatusChange(event.target.value as PlanStatus)}
        className={cn(
          'border-line bg-abyss/80 text-muted rounded-lg border px-2 py-1 text-xs',
          'focus:border-neon-cyan/70 focus:ring-neon-cyan/20 focus:ring-2 focus:outline-none',
        )}
      >
        {planStatuses.map((status) => (
          <option key={status} value={status}>
            {statusLabels[status]}
          </option>
        ))}
      </select>

      <span className="sr-only">{statusLabels[item.status]}</span>
      <Badge variant={statusBadgeVariant[item.status]} size="sm" className="hidden sm:inline-flex">
        {statusLabels[item.status]}
      </Badge>

      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={onDelete}
        aria-label={`Delete activity ${item.title}`}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
      </Button>
    </li>
  )
}
