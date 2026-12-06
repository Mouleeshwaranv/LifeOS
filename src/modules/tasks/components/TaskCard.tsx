import { CalendarDays, Check, Pencil, Play, RotateCcw, Trash2, Zap } from 'lucide-react'

import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { cn } from '@/lib/utils/cn'

import {
  formatTaskDueDate,
  taskDifficultyBadgeVariant,
  taskPriorityDotClass,
  taskStatusBadgeVariant,
} from '../presentation'
import {
  canCompleteTask,
  canReopenTask,
  canStartTask,
  isTaskOverdue,
  taskDifficultyLabels,
  taskPriorityLabels,
  taskStatusLabels,
  type Task,
} from '../types'
import { xpRewardFor } from '../xp'

export interface TaskCardProps {
  task: Task
  isBusy?: boolean
  onEdit: (task: Task) => void
  onStart: (task: Task) => void
  onComplete: (task: Task) => void
  onReopen: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskCard({
  task,
  isBusy = false,
  onEdit,
  onStart,
  onComplete,
  onReopen,
  onDelete,
}: TaskCardProps) {
  const overdue = isTaskOverdue(task)
  const completed = task.status === 'completed'
  const hasEarnedXp = task.xp_awarded > 0
  const showsEarnedXp = hasEarnedXp || completed
  // A completed task with no award must never show an estimated future reward;
  // it cannot be completed again, so the accurate value is zero earned XP.
  const xpValue = hasEarnedXp ? task.xp_awarded : completed ? 0 : xpRewardFor(task.difficulty)

  return (
    <GlassPanel
      padding="sm"
      className={cn(
        'group hover:border-line-strong h-full transition-colors duration-200',
        completed && 'opacity-80',
      )}
    >
      <article className="flex h-full flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={taskStatusBadgeVariant[task.status]} size="sm">
            {taskStatusLabels[task.status]}
          </Badge>

          <span className="text-faint inline-flex items-center gap-1.5 text-xs">
            <span
              className={cn('h-1.5 w-1.5 rounded-full', taskPriorityDotClass[task.priority])}
              aria-hidden="true"
            />
            {taskPriorityLabels[task.priority]} priority
          </span>

          <Badge variant={taskDifficultyBadgeVariant[task.difficulty]} size="sm">
            {taskDifficultyLabels[task.difficulty]}
          </Badge>

          {overdue ? (
            <Badge variant="danger" size="sm">
              Overdue
            </Badge>
          ) : null}
        </div>

        <div className="min-w-0 space-y-1.5">
          <h3
            className={cn(
              'font-display text-ink text-base leading-snug font-semibold',
              completed && 'text-muted line-through',
            )}
          >
            {task.title}
          </h3>
          {task.description ? (
            <p className="text-muted line-clamp-2 text-sm">{task.description}</p>
          ) : (
            <p className="text-faint text-sm italic">No description</p>
          )}
        </div>

        <div className="text-faint mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className={cn('inline-flex items-center gap-1.5', overdue && 'text-danger')}>
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            {formatTaskDueDate(task.due_at)}
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1.5',
              hasEarnedXp ? 'text-success' : completed ? 'text-faint' : 'text-neon-cyan',
            )}
            title={
              hasEarnedXp
                ? 'Earned XP is permanent and is never awarded twice.'
                : completed
                  ? 'This task was completed without an XP award.'
                  : 'Estimated reward for this difficulty.'
            }
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            {showsEarnedXp ? `${xpValue} XP earned` : `${xpValue} XP reward`}
          </span>
        </div>

        <div className="border-line flex flex-wrap items-center gap-2 border-t pt-3">
          {canStartTask(task.status) ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onStart(task)}
              disabled={isBusy}
              aria-label={`Start ${task.title}`}
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Start
            </Button>
          ) : null}

          {canCompleteTask(task.status) ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onComplete(task)}
              disabled={isBusy}
              aria-label={`Complete ${task.title}`}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Complete
            </Button>
          ) : null}

          {canReopenTask(task.status) ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onReopen(task)}
              disabled={isBusy}
              aria-label={`Reopen ${task.title}`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reopen
            </Button>
          ) : null}

          <span className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onEdit(task)}
              disabled={isBusy}
              aria-label={`Edit ${task.title}`}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onDelete(task)}
              disabled={isBusy}
              aria-label={`Delete ${task.title}`}
              className="hover:text-danger"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </Button>
          </span>
        </div>
      </article>
    </GlassPanel>
  )
}
