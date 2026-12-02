import { CalendarDays, ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Input } from '@/components/ui/Input'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { Select } from '@/components/ui/Select'
import { cn } from '@/lib/utils/cn'

import { formatDateRange, todayIso } from '../date-ranges'
import { cadenceBadgeVariant, priorityDotClass, statusBadgeVariant } from '../presentation'
import {
  getErrorMessage,
  getFieldErrors,
  planItemInputSchema,
  type PlanItemInput,
  type PlanItemPatch,
} from '../schemas'
import { progressForItems } from '../stats'
import {
  cadenceLabels,
  itemKindLabels,
  planItemKinds,
  priorityLabels,
  statusLabels,
  type PlanItemKind,
  type PlanWithItems,
} from '../types'
import { PlanItemRow } from './PlanItemRow'

export interface PlanCardProps {
  plan: PlanWithItems
  onEdit: (plan: PlanWithItems) => void
  onDelete: (plan: PlanWithItems) => void
  onAddItem: (planId: string, input: PlanItemInput) => Promise<void>
  onUpdateItem: (itemId: string, patch: PlanItemPatch) => Promise<void>
  onDeleteItem: (itemId: string) => Promise<void>
}

export function PlanCard({
  plan,
  onEdit,
  onDelete,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
}: PlanCardProps) {
  const today = todayIso()
  const [isExpanded, setIsExpanded] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [newItemTitle, setNewItemTitle] = useState('')
  const [newItemKind, setNewItemKind] = useState<PlanItemKind>('task')
  const [newItemDue, setNewItemDue] = useState('')
  const [itemErrors, setItemErrors] = useState<Record<string, string>>({})
  const [itemError, setItemError] = useState<string | null>(null)
  const [isSavingItem, setIsSavingItem] = useState(false)

  const progress = progressForItems(plan.items)
  const isActive = plan.status === 'planned' || plan.status === 'in_progress'
  const isOverdue = isActive && plan.due_on < today

  async function handleAddItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setItemError(null)

    const parsed = planItemInputSchema.safeParse({
      title: newItemTitle,
      description: '',
      kind: newItemKind,
      status: 'planned',
      priority: 'medium',
      due_on: newItemDue,
    })

    if (!parsed.success) {
      setItemErrors(getFieldErrors(parsed.error))
      return
    }

    setItemErrors({})
    setIsSavingItem(true)

    try {
      await onAddItem(plan.id, parsed.data)
      setNewItemTitle('')
      setNewItemDue('')
      setIsAdding(false)
    } catch (error) {
      setItemError(getErrorMessage(error))
    } finally {
      setIsSavingItem(false)
    }
  }

  async function handleItemStatus(itemId: string, status: PlanWithItems['status']) {
    setItemError(null)
    try {
      await onUpdateItem(itemId, { status })
    } catch (error) {
      setItemError(getErrorMessage(error))
    }
  }

  async function handleDeleteItem(itemId: string) {
    setItemError(null)
    try {
      await onDeleteItem(itemId)
    } catch (error) {
      setItemError(getErrorMessage(error))
    }
  }

  return (
    <GlassPanel
      padding="md"
      className={cn(
        'relative overflow-hidden transition-colors',
        plan.status === 'cancelled' && 'opacity-70',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={cadenceBadgeVariant[plan.cadence]} size="sm">
              {cadenceLabels[plan.cadence]}
            </Badge>
            <Badge variant={statusBadgeVariant[plan.status]} size="sm">
              {statusLabels[plan.status]}
            </Badge>
            {isOverdue ? (
              <Badge variant="danger" size="sm">
                Overdue
              </Badge>
            ) : null}
          </div>
          <h3 className="font-display text-ink mt-2 text-base font-semibold break-words">
            {plan.title}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onEdit(plan)}
            aria-label={`Edit ${plan.title}`}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(plan)}
            aria-label={`Delete ${plan.title}`}
          >
            <Trash2 className="text-danger h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {plan.description ? (
        <p className="text-muted mt-2 line-clamp-2 text-sm leading-relaxed">{plan.description}</p>
      ) : null}

      <div className="text-faint mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
          {formatDateRange(plan.starts_on, plan.due_on)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className={cn('h-1.5 w-1.5 rounded-full', priorityDotClass[plan.priority])}
            aria-hidden="true"
          />
          {priorityLabels[plan.priority]} priority
        </span>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-muted">Progress</span>
          <span className="text-faint">
            {progress.completed}/{progress.total} · {progress.percent}%
          </span>
        </div>
        <ProgressBar
          value={progress.percent}
          label={`Progress for ${plan.title}`}
          className="mt-2"
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          size="sm"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((value) => !value)}
        >
          <ChevronDown
            className={cn('h-4 w-4 transition-transform', isExpanded && 'rotate-180')}
            aria-hidden="true"
          />
          {isExpanded ? 'Hide activities' : `Show activities (${plan.items.length})`}
        </Button>
      </div>

      {isExpanded ? (
        <div className="border-line mt-3 space-y-2 border-t pt-3">
          {plan.items.length === 0 ? (
            <p className="text-faint text-sm">
              No activities yet. Add the first task or activity for this plan.
            </p>
          ) : (
            <ul className="space-y-2">
              {plan.items.map((item) => (
                <PlanItemRow
                  key={item.id}
                  item={item}
                  today={today}
                  onStatusChange={(status) => void handleItemStatus(item.id, status)}
                  onDelete={() => void handleDeleteItem(item.id)}
                />
              ))}
            </ul>
          )}

          {itemError ? (
            <p role="alert" className="text-danger text-xs">
              {itemError}
            </p>
          ) : null}

          {isAdding ? (
            <form
              className="border-line bg-void/40 space-y-3 rounded-xl border p-3"
              onSubmit={(event) => void handleAddItem(event)}
              noValidate
            >
              <Input
                label="Activity"
                name={`new-item-${plan.id}`}
                placeholder="Draft the weekly review"
                value={newItemTitle}
                onChange={(event) => setNewItemTitle(event.target.value)}
                error={itemErrors.title}
                maxLength={160}
                required
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Type"
                  value={newItemKind}
                  onChange={(event) => setNewItemKind(event.target.value as PlanItemKind)}
                >
                  {planItemKinds.map((kind) => (
                    <option key={kind} value={kind}>
                      {itemKindLabels[kind]}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Due date"
                  type="date"
                  value={newItemDue}
                  min={plan.starts_on}
                  max={plan.due_on}
                  onChange={(event) => setNewItemDue(event.target.value)}
                  error={itemErrors.due_on}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setIsAdding(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" isLoading={isSavingItem}>
                  Add activity
                </Button>
              </div>
            </form>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => setIsAdding(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add task or activity
            </Button>
          )}
        </div>
      ) : null}
    </GlassPanel>
  )
}
