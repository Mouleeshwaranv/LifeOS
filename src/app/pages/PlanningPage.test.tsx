import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion } from 'framer-motion'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { todayIso } from '@/modules/planning/date-ranges'
import type { PlanWithItems } from '@/modules/planning/types'

import { PlanningPage } from './PlanningPage'

const hooks = vi.hoisted(() => ({
  usePlans: vi.fn(),
  usePlanningOverview: vi.fn(),
  useCreatePlan: vi.fn(),
  useUpdatePlan: vi.fn(),
  useDeletePlan: vi.fn(),
  useCreatePlanItem: vi.fn(),
  useUpdatePlanItem: vi.fn(),
  useDeletePlanItem: vi.fn(),
}))

vi.mock('@/modules/planning/queries', () => hooks)

const deletePlan = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => ({ userId: 'user-1' as string | null }))

vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => ({ user: auth.userId ? { id: auth.userId } : null }),
}))

const today = todayIso()

function makePlan(overrides: Partial<PlanWithItems> = {}): PlanWithItems {
  return {
    id: 'plan-1',
    user_id: 'user-1',
    title: 'Weekly plan',
    description: 'A focused week.',
    cadence: 'weekly',
    status: 'in_progress',
    priority: 'high',
    starts_on: today,
    due_on: today,
    created_at: '2026-12-01T08:00:00.000Z',
    updated_at: '2026-12-01T08:00:00.000Z',
    items: [],
    ...overrides,
  }
}

function plansQuery(overrides: Record<string, unknown> = {}) {
  return {
    data: [makePlan()],
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    isFetching: false,
    ...overrides,
  }
}

function renderPage() {
  return render(
    <LazyMotion features={domAnimation}>
      <PlanningPage />
    </LazyMotion>,
  )
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })

  return { promise, resolve, reject }
}

beforeEach(() => {
  auth.userId = 'user-1'
  hooks.usePlans.mockReturnValue(plansQuery())
  hooks.usePlanningOverview.mockReturnValue({ data: undefined })
  hooks.useCreatePlan.mockReturnValue({ mutateAsync: vi.fn() })
  hooks.useUpdatePlan.mockReturnValue({ mutateAsync: vi.fn() })
  hooks.useDeletePlan.mockReturnValue({ mutateAsync: deletePlan })
  hooks.useCreatePlanItem.mockReturnValue({ mutateAsync: vi.fn() })
  hooks.useUpdatePlanItem.mockReturnValue({ mutateAsync: vi.fn() })
  hooks.useDeletePlanItem.mockReturnValue({ mutateAsync: vi.fn() })
  deletePlan.mockResolvedValue(undefined)
})

describe('PlanningPage', () => {
  it('shows a loading state while plans are fetched', () => {
    hooks.usePlans.mockReturnValue(plansQuery({ data: [], isLoading: true }))

    renderPage()

    expect(screen.getByLabelText('Loading plans')).toBeInTheDocument()
  })

  it('shows the empty state with a create call to action', () => {
    hooks.usePlans.mockReturnValue(plansQuery({ data: [] }))

    renderPage()

    expect(screen.getByRole('heading', { name: 'Create your first plan' })).toBeInTheDocument()
  })

  it('renders plans in the list view and can filter them out', async () => {
    const user = userEvent.setup()
    renderPage()

    expect(screen.getByText('Weekly plan')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Status'), 'cancelled')

    expect(screen.getByText('No plans match those filters')).toBeInTheDocument()
  })

  it('shows an error with a retry action', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    hooks.usePlans.mockReturnValue(
      plansQuery({ data: [], isError: true, error: new Error('network down'), refetch }),
    )

    renderPage()

    expect(screen.getByText('Could not load your plans')).toBeInTheDocument()
    expect(screen.getByText('network down')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('opens the create dialog from the header', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'New plan' }))

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'New plan' })).toBeInTheDocument()
  })

  it('confirms before deleting a plan', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Delete Weekly plan' }))
    expect(screen.getByRole('heading', { name: 'Delete plan' })).toBeInTheDocument()

    const confirm = screen
      .getAllByRole('button', { name: 'Delete plan' })
      .find((button) => button.getAttribute('type') === 'button')

    await user.click(confirm!)

    await waitFor(() => expect(deletePlan).toHaveBeenCalledWith('plan-1'))
  })

  it('does not show account A delete feedback after switching to account B', async () => {
    const user = userEvent.setup()
    const pending = deferred<void>()
    deletePlan.mockReturnValue(pending.promise)

    const view = renderPage()

    await user.click(screen.getByRole('button', { name: 'Delete Weekly plan' }))
    await user.click(screen.getByRole('button', { name: 'Delete plan' }))
    await waitFor(() => expect(deletePlan).toHaveBeenCalledWith('plan-1'))

    auth.userId = 'user-2'
    view.rerender(
      <LazyMotion features={domAnimation}>
        <PlanningPage />
      </LazyMotion>,
    )

    pending.resolve()
    await act(async () => {
      await Promise.resolve()
    })

    expect(screen.queryByText('Deleted “Weekly plan”.')).not.toBeInTheDocument()
  })
})
