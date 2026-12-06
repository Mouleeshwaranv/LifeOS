import { CalendarRange, LayoutList, Plus } from 'lucide-react'
import { useState } from 'react'

import { useActiveUserIdRef } from '@/app/providers/useActiveUserId'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Modal } from '@/components/ui/Modal'
import { PageHeader } from '@/components/ui/PageHeader'
import { Select } from '@/components/ui/Select'
import { PlanCalendar } from '@/modules/planning/components/PlanCalendar'
import { PlanFormDialog } from '@/modules/planning/components/PlanFormDialog'
import { PlanList } from '@/modules/planning/components/PlanList'
import { PlanningStats } from '@/modules/planning/components/PlanningStats'
import {
  useCreatePlan,
  useCreatePlanItem,
  useDeletePlan,
  useDeletePlanItem,
  usePlans,
  usePlanningOverview,
  useUpdatePlan,
  useUpdatePlanItem,
} from '@/modules/planning/queries'
import {
  getErrorMessage,
  type PlanInput,
  type PlanItemInput,
  type PlanItemPatch,
} from '@/modules/planning/schemas'
import { emptyPlanningSummary, type PlanningSummary } from '@/modules/planning/stats'
import {
  cadenceLabels,
  planCadences,
  planStatuses,
  statusLabels,
  type PlanCadence,
  type PlanStatus,
  type PlanWithItems,
} from '@/modules/planning/types'
import { cn } from '@/lib/utils/cn'

type ViewMode = 'list' | 'calendar'
type CadenceFilter = PlanCadence | 'all'
type StatusFilter = PlanStatus | 'all'

interface DialogState {
  plan?: PlanWithItems
  defaultDate?: string
}

type Feedback = { kind: 'success' | 'error'; message: string }

export function PlanningPage() {
  const { data: plans = [], isLoading, isError, error, refetch, isFetching } = usePlans()

  const { data: overview } = usePlanningOverview()
  const activeUserIdRef = useActiveUserIdRef()

  const createPlan = useCreatePlan()
  const updatePlan = useUpdatePlan()
  const deletePlan = useDeletePlan()
  const createItem = useCreatePlanItem()
  const updateItem = useUpdatePlanItem()
  const deleteItem = useDeletePlanItem()

  const [view, setView] = useState<ViewMode>('list')
  const [cadenceFilter, setCadenceFilter] = useState<CadenceFilter>('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [pendingDelete, setPendingDelete] = useState<PlanWithItems | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const summary: PlanningSummary = overview?.summary ?? emptyPlanningSummary

  const filteredPlans = plans.filter((plan) => {
    if (cadenceFilter !== 'all' && plan.cadence !== cadenceFilter) return false
    if (statusFilter !== 'all' && plan.status !== statusFilter) return false
    return true
  })

  async function handleSubmit(input: PlanInput) {
    const initiatingUserId = activeUserIdRef.current

    if (dialog?.plan) {
      await updatePlan.mutateAsync({ id: dialog.plan.id, input })
      if (activeUserIdRef.current !== initiatingUserId) return
      setFeedback({ kind: 'success', message: 'Plan updated.' })
    } else {
      await createPlan.mutateAsync(input)
      if (activeUserIdRef.current !== initiatingUserId) return
      setFeedback({ kind: 'success', message: 'Plan created.' })
    }

    if (activeUserIdRef.current !== initiatingUserId) return
    setDialog(null)
  }

  async function handleDelete() {
    if (!pendingDelete) return

    const initiatingUserId = activeUserIdRef.current
    const plan = pendingDelete

    try {
      await deletePlan.mutateAsync(plan.id)
      if (activeUserIdRef.current !== initiatingUserId) return
      setFeedback({ kind: 'success', message: `Deleted “${plan.title}”.` })
      setPendingDelete(null)
    } catch (deleteError) {
      if (activeUserIdRef.current !== initiatingUserId) return
      setFeedback({ kind: 'error', message: getErrorMessage(deleteError) })
      setPendingDelete(null)
    }
  }

  async function handleAddItem(planId: string, input: PlanItemInput) {
    const initiatingUserId = activeUserIdRef.current
    await createItem.mutateAsync({ planId, input })
    if (activeUserIdRef.current !== initiatingUserId) return
    setFeedback({ kind: 'success', message: 'Activity added.' })
  }

  async function handleUpdateItem(itemId: string, patch: PlanItemPatch) {
    await updateItem.mutateAsync({ id: itemId, patch })
  }

  async function handleDeleteItem(itemId: string) {
    const initiatingUserId = activeUserIdRef.current
    await deleteItem.mutateAsync(itemId)
    if (activeUserIdRef.current !== initiatingUserId) return
    setFeedback({ kind: 'success', message: 'Activity removed.' })
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-7">
      <PageHeader
        eyebrow="Plan · Phase 2"
        title="Planning"
        description="Shape daily, weekly and monthly plans, then track the tasks and activities that move them forward."
        actions={
          <>
            <Badge variant="success" size="sm">
              Live
            </Badge>
            <Button size="sm" onClick={() => setDialog({})}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New plan
            </Button>
          </>
        }
      />

      <PlanningStats summary={summary} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="border-line bg-void/50 flex items-center gap-1 rounded-xl border p-1">
          <Button
            variant={view === 'list' ? 'secondary' : 'ghost'}
            size="sm"
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
          >
            <LayoutList className="h-4 w-4" aria-hidden="true" />
            List
          </Button>
          <Button
            variant={view === 'calendar' ? 'secondary' : 'ghost'}
            size="sm"
            aria-pressed={view === 'calendar'}
            onClick={() => setView('calendar')}
          >
            <CalendarRange className="h-4 w-4" aria-hidden="true" />
            Calendar
          </Button>
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <Select
            label="Cadence"
            className="h-9 w-36"
            value={cadenceFilter}
            onChange={(event) => setCadenceFilter(event.target.value as CadenceFilter)}
          >
            <option value="all">All cadences</option>
            {planCadences.map((cadence) => (
              <option key={cadence} value={cadence}>
                {cadenceLabels[cadence]}
              </option>
            ))}
          </Select>
          <Select
            label="Status"
            className="h-9 w-36"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
          >
            <option value="all">All statuses</option>
            {planStatuses.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </Select>
        </div>
      </div>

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
        <PlanningLoading />
      ) : isError ? (
        <GlassPanel padding="lg" className="border-danger/30">
          <div role="alert" className="space-y-3">
            <h2 className="font-display text-ink text-lg font-semibold">
              Could not load your plans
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
      ) : plans.length === 0 ? (
        <GlassPanel padding="lg" className="text-center">
          <div className="border-neon-purple/30 bg-neon-purple/10 mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border">
            <CalendarRange className="text-neon-purple h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-ink mt-4 text-lg font-semibold">
            Create your first plan
          </h2>
          <p className="text-muted mx-auto mt-2 max-w-md text-sm">
            Start with one daily, weekly or monthly intention, then add the tasks and activities
            that make it real.
          </p>
          <Button className="mt-5" onClick={() => setDialog({})}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            New plan
          </Button>
        </GlassPanel>
      ) : filteredPlans.length === 0 ? (
        <GlassPanel padding="lg" className="text-center">
          <h2 className="font-display text-ink text-lg font-semibold">
            No plans match those filters
          </h2>
          <p className="text-muted mt-2 text-sm">
            Clear the filters to see all of your plans again.
          </p>
          <Button
            className="mt-5"
            variant="secondary"
            size="sm"
            onClick={() => {
              setCadenceFilter('all')
              setStatusFilter('all')
            }}
          >
            Clear filters
          </Button>
        </GlassPanel>
      ) : view === 'list' ? (
        <PlanList
          plans={filteredPlans}
          onEdit={(plan) => setDialog({ plan })}
          onDelete={setPendingDelete}
          onAddItem={handleAddItem}
          onUpdateItem={handleUpdateItem}
          onDeleteItem={handleDeleteItem}
        />
      ) : (
        <PlanCalendar
          plans={filteredPlans}
          onCreate={(iso) => setDialog({ defaultDate: iso })}
          onOpen={(plan) => setDialog({ plan })}
        />
      )}

      {dialog ? (
        <PlanFormDialog
          plan={dialog.plan}
          defaultDate={dialog.defaultDate}
          onClose={() => setDialog(null)}
          onSubmit={handleSubmit}
        />
      ) : null}

      <Modal
        open={pendingDelete !== null}
        title="Delete plan"
        description={
          pendingDelete
            ? `“${pendingDelete.title}” and its ${pendingDelete.items.length} activit${
                pendingDelete.items.length === 1 ? 'y' : 'ies'
              } will be permanently removed.`
            : undefined
        }
        onClose={() => setPendingDelete(null)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()}>
              Delete plan
            </Button>
          </>
        }
      >
        <p role="alert" className="text-muted text-sm">
          This cannot be undone.
        </p>
      </Modal>
    </div>
  )
}

function PlanningLoading() {
  return (
    <div className="grid gap-3 xl:grid-cols-2" aria-busy="true" aria-label="Loading plans">
      {[0, 1, 2, 3].map((index) => (
        <GlassPanel key={index} padding="md" className={cn('animate-pulse space-y-3')}>
          <div className="flex gap-2">
            <span className="bg-elevated rounded-pill h-5 w-16" />
            <span className="bg-elevated rounded-pill h-5 w-20" />
          </div>
          <div className="bg-elevated h-4 w-2/3 rounded" />
          <div className="bg-elevated/70 h-3 w-full rounded" />
          <div className="bg-elevated/70 rounded-pill h-2 w-full" />
        </GlassPanel>
      ))}
      <span className="sr-only">Loading plans…</span>
    </div>
  )
}
