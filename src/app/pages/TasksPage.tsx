import { m } from 'framer-motion'
import { ListChecks, Plus, Sparkles } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'

import { useActiveUserIdRef } from '@/app/providers/useActiveUserId'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { cn } from '@/lib/utils/cn'
import { useUserStats } from '@/modules/gamification/queries'
import { TaskFiltersBar } from '@/modules/tasks/components/TaskFiltersBar'
import { TaskFormDialog } from '@/modules/tasks/components/TaskFormDialog'
import { TaskList } from '@/modules/tasks/components/TaskList'
import { TaskStats } from '@/modules/tasks/components/TaskStats'
import {
  filterTasks,
  hasActiveTaskFilters,
  sortTasks,
  summarizeTasks,
  type TaskSort,
} from '@/modules/tasks/presentation'
import {
  useCompleteTask,
  useCreateTask,
  useDeleteTask,
  useReopenTask,
  useStartTask,
  useTasks,
  useUpdateTask,
} from '@/modules/tasks/queries'
import { getErrorMessage } from '@/modules/tasks/schemas'
import type { CreateTaskInput, Task, TaskFilters } from '@/modules/tasks/types'

interface DialogState {
  task?: Task
}

type Feedback = { kind: 'success' | 'error'; message: string }

export function TasksPage() {
  const { data: tasks = [], isLoading, isError, error, refetch, isFetching } = useTasks()
  const userStats = useUserStats()
  const activeUserIdRef = useActiveUserIdRef()

  const createTask = useCreateTask()
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()
  const startTask = useStartTask()
  const completeTask = useCompleteTask()
  const reopenTask = useReopenTask()

  const [filters, setFilters] = useState<TaskFilters>({})
  const [sort, setSort] = useState<TaskSort>('due_asc')
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null)
  const [busyTaskIds, setBusyTaskIds] = useState<ReadonlySet<string>>(() => new Set<string>())
  const busyTaskIdsRef = useRef<Set<string>>(new Set<string>())
  const [isDeleting, setIsDeleting] = useState(false)
  const deleteInFlightRef = useRef(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const summary = useMemo(() => summarizeTasks(tasks), [tasks])
  const hasFilters = hasActiveTaskFilters(filters)
  const visibleTasks = useMemo(
    () => sortTasks(filterTasks(tasks, filters), sort),
    [tasks, filters, sort],
  )

  async function handleSubmit(input: CreateTaskInput) {
    const initiatingUserId = activeUserIdRef.current
    const editedTask = dialog?.task

    if (editedTask) {
      await updateTask.mutateAsync({ id: editedTask.id, input })
      if (activeUserIdRef.current !== initiatingUserId) return
      setFeedback({
        kind: 'success',
        message:
          editedTask.xp_awarded > 0
            ? 'Task updated. Previously earned XP was preserved.'
            : 'Task updated.',
      })
    } else {
      await createTask.mutateAsync(input)
      if (activeUserIdRef.current !== initiatingUserId) return
      setFeedback({ kind: 'success', message: 'Task created.' })
    }

    if (activeUserIdRef.current !== initiatingUserId) return
    setDialog(null)
  }

  function markTaskBusy(taskId: string): boolean {
    // The ref is the synchronous guard: a second click can arrive before React
    // has re-rendered the disabled buttons, so state alone is not enough.
    if (busyTaskIdsRef.current.has(taskId)) return false

    busyTaskIdsRef.current.add(taskId)
    setBusyTaskIds(new Set(busyTaskIdsRef.current))
    return true
  }

  function clearTaskBusy(taskId: string) {
    if (!busyTaskIdsRef.current.delete(taskId)) return

    setBusyTaskIds(new Set(busyTaskIdsRef.current))
  }

  async function handleStatusAction(task: Task, action: 'start' | 'complete' | 'reopen') {
    if (!markTaskBusy(task.id)) return

    const initiatingUserId = activeUserIdRef.current
    setFeedback(null)

    try {
      if (action === 'start') {
        await startTask.mutateAsync(task.id)
        if (activeUserIdRef.current !== initiatingUserId) return
        setFeedback({ kind: 'success', message: `Started “${task.title}”.` })
      } else if (action === 'reopen') {
        await reopenTask.mutateAsync(task.id)
        if (activeUserIdRef.current !== initiatingUserId) return
        setFeedback({ kind: 'success', message: `Reopened “${task.title}”.` })
      } else {
        const result = await completeTask.mutateAsync(task.id)
        if (activeUserIdRef.current !== initiatingUserId) return
        const suffix = result.awarded > 0 ? ` +${result.awarded} XP` : ''
        setFeedback({ kind: 'success', message: `Completed “${task.title}”${suffix}.` })
      }
    } catch (actionError) {
      if (activeUserIdRef.current !== initiatingUserId) return
      setFeedback({ kind: 'error', message: getErrorMessage(actionError) })
    } finally {
      clearTaskBusy(task.id)
    }
  }

  async function handleDelete() {
    if (!pendingDelete || deleteInFlightRef.current) return

    const task = pendingDelete
    if (!markTaskBusy(task.id)) return

    const initiatingUserId = activeUserIdRef.current
    deleteInFlightRef.current = true
    setIsDeleting(true)

    try {
      await deleteTask.mutateAsync(task.id)
      if (activeUserIdRef.current !== initiatingUserId) return
      setFeedback({ kind: 'success', message: `Deleted “${task.title}”.` })
      setPendingDelete(null)
    } catch (deleteError) {
      if (activeUserIdRef.current !== initiatingUserId) return
      setFeedback({ kind: 'error', message: getErrorMessage(deleteError) })
      setPendingDelete(null)
    } finally {
      deleteInFlightRef.current = false
      clearTaskBusy(task.id)
      setIsDeleting(false)
    }
  }

  function clearFilters() {
    setFilters({})
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <PageHeader
        eyebrow="Plan · Phase 2"
        title="Tasks"
        description="Capture the next action, move it through focus, and let real progress earn XP."
        actions={
          <>
            <Badge variant="success" size="sm">
              Live
            </Badge>
            <Button size="sm" onClick={() => setDialog({})}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New task
            </Button>
          </>
        }
      />

      <TaskStats
        summary={summary}
        totalXp={userStats.data?.total_xp ?? null}
        level={userStats.data?.level ?? null}
        isStatsLoading={userStats.isLoading}
        isStatsError={userStats.isError}
      />

      <TaskFiltersBar
        filters={filters}
        sort={sort}
        hasFilters={hasFilters}
        onFiltersChange={setFilters}
        onSortChange={setSort}
        onClear={clearFilters}
      />

      {feedback ? (
        <p
          role={feedback.kind === 'error' ? 'alert' : 'status'}
          className={cn(
            'rounded-xl border px-3 py-2 text-sm',
            feedback.kind === 'error'
              ? 'border-danger/30 bg-danger/10 text-danger'
              : 'border-success/30 bg-success/10 text-success',
          )}
        >
          {feedback.message}
        </p>
      ) : null}

      {isLoading ? (
        <TasksLoading />
      ) : isError ? (
        <GlassPanel padding="lg" className="border-danger/30">
          <div role="alert" className="space-y-3">
            <h2 className="font-display text-ink text-lg font-semibold">
              Could not load your tasks
            </h2>
            <p className="text-muted text-sm">{getErrorMessage(error)}</p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
              isLoading={isFetching}
            >
              Try again
            </Button>
          </div>
        </GlassPanel>
      ) : tasks.length === 0 ? (
        <EmptyState onCreate={() => setDialog({})} />
      ) : visibleTasks.length === 0 ? (
        <GlassPanel padding="lg" className="text-center">
          <div className="border-neon-cyan/30 bg-neon-cyan/10 mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border">
            <Sparkles className="text-neon-cyan h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-ink mt-4 text-lg font-semibold">
            No tasks match those filters
          </h2>
          <p className="text-muted mx-auto mt-2 max-w-md text-sm">
            Try a different search or clear the filters to see your full task list again.
          </p>
          <Button className="mt-5" variant="secondary" size="sm" onClick={clearFilters}>
            Clear filters
          </Button>
        </GlassPanel>
      ) : (
        <m.section
          aria-labelledby="task-list-heading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="task-list-heading" className="font-display text-ink text-lg font-semibold">
                Your tasks
              </h2>
              <p className="text-faint text-sm">
                Showing {visibleTasks.length} of {tasks.length} task
                {tasks.length === 1 ? '' : 's'}
              </p>
            </div>
          </div>

          <TaskList
            tasks={visibleTasks}
            busyTaskIds={busyTaskIds}
            onEdit={(task) => setDialog({ task })}
            onStart={(task) => void handleStatusAction(task, 'start')}
            onComplete={(task) => void handleStatusAction(task, 'complete')}
            onReopen={(task) => void handleStatusAction(task, 'reopen')}
            onDelete={setPendingDelete}
          />
        </m.section>
      )}

      {dialog ? (
        <TaskFormDialog
          key={dialog.task?.id ?? 'new-task'}
          task={dialog.task}
          onClose={() => setDialog(null)}
          onSubmit={handleSubmit}
        />
      ) : null}

      <Modal
        open={pendingDelete !== null}
        title="Delete task"
        description={
          pendingDelete ? `“${pendingDelete.title}” will be permanently removed.` : undefined
        }
        onClose={() => {
          if (!isDeleting) setPendingDelete(null)
        }}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} isLoading={isDeleting}>
              Delete task
            </Button>
          </>
        }
      >
        <p role="alert" className="text-muted text-sm">
          Any XP already earned from this task is kept in your ledger. This action cannot be undone.
        </p>
      </Modal>
    </div>
  )
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <GlassPanel padding="lg" className="text-center">
      <div className="border-neon-purple/30 bg-neon-purple/10 mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border">
        <ListChecks className="text-neon-purple h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="font-display text-ink mt-4 text-lg font-semibold">Create your first task</h2>
      <p className="text-muted mx-auto mt-2 max-w-md text-sm">
        Start with one clear next action. Completing it moves your XP and level forward.
      </p>
      <Button className="mt-5" onClick={onCreate}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        New task
      </Button>
    </GlassPanel>
  )
}

function TasksLoading() {
  return (
    <div className="grid gap-3 xl:grid-cols-2" aria-busy="true" aria-label="Loading tasks">
      {[0, 1, 2, 3].map((index) => (
        <GlassPanel key={index} padding="md" className="animate-pulse space-y-3">
          <div className="flex gap-2">
            <span className="bg-elevated rounded-pill h-5 w-16" />
            <span className="bg-elevated rounded-pill h-5 w-20" />
          </div>
          <div className="bg-elevated h-4 w-2/3 rounded" />
          <div className="bg-elevated/70 h-3 w-full rounded" />
          <div className="bg-elevated/70 h-3 w-4/5 rounded" />
          <div className="border-line flex gap-2 border-t pt-3">
            <span className="bg-elevated h-8 w-20 rounded-xl" />
            <span className="bg-elevated h-8 w-24 rounded-xl" />
          </div>
        </GlassPanel>
      ))}
      <span className="sr-only">Loading tasks…</span>
    </div>
  )
}
