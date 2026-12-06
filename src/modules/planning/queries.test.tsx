import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { clearPrivateQueryCache } from '@/lib/query/private-cache'

import type { PlanInput, PlanItemInput } from './schemas'
import type { Plan, PlanItem } from './types'

const api = vi.hoisted(() => ({
  createPlan: vi.fn(),
  createPlanItem: vi.fn(),
  deletePlan: vi.fn(),
  deletePlanItem: vi.fn(),
  getPlanningOverview: vi.fn(),
  listPlans: vi.fn(),
  updatePlan: vi.fn(),
  updatePlanItem: vi.fn(),
}))

const auth = vi.hoisted(() => ({ userId: 'user-1' as string | null }))

vi.mock('./api', () => api)
vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => ({ user: auth.userId ? { id: auth.userId } : null }),
}))

const {
  planningKeys,
  useCreatePlan,
  useCreatePlanItem,
  useDeletePlan,
  useDeletePlanItem,
  useUpdatePlan,
  useUpdatePlanItem,
} = await import('./queries')

const planInput: PlanInput = {
  title: 'Weekly plan',
  description: '',
  cadence: 'weekly',
  status: 'planned',
  priority: 'medium',
  starts_on: '2026-12-01',
  due_on: '2026-12-07',
}

const planItemInput: PlanItemInput = {
  title: 'Deep work block',
  description: '',
  kind: 'task',
  status: 'planned',
  priority: 'medium',
  due_on: null,
}

const plan: Plan = {
  id: 'plan-1',
  user_id: 'user-a',
  ...planInput,
  created_at: '2026-12-01T08:00:00.000Z',
  updated_at: '2026-12-01T08:00:00.000Z',
}

const planItem: PlanItem = {
  id: 'item-1',
  plan_id: 'plan-1',
  user_id: 'user-a',
  ...planItemInput,
  position: 0,
  created_at: '2026-12-01T08:00:00.000Z',
  updated_at: '2026-12-01T08:00:00.000Z',
}

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return {
    queryClient,
    wrapper({ children }: { children: ReactNode }) {
      return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    },
  }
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

/**
 * Starts a planning mutation as user-a, switches the active account to user-b,
 * clears the private cache, then settles the original mutation. Only user-a's
 * planning prefix may be invalidated.
 */
async function expectOwnerScopedInvalidation<TVariables>(
  mock: ReturnType<typeof vi.fn>,
  useMutationHook: () => { mutateAsync: (variables: TVariables) => Promise<unknown> },
  variables: TVariables,
  settledValue?: unknown,
) {
  const { queryClient, wrapper } = createWrapper()
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
  const pending = deferred<unknown>()
  mock.mockReturnValue(pending.promise)

  auth.userId = 'user-a'
  const { result, rerender } = renderHook(useMutationHook, { wrapper })

  const mutation = result.current.mutateAsync(variables)
  await waitFor(() => expect(mock).toHaveBeenCalledTimes(1))

  auth.userId = 'user-b'
  rerender()
  clearPrivateQueryCache(queryClient)

  pending.resolve(settledValue)
  await mutation

  expect(invalidate).toHaveBeenCalledWith({ queryKey: planningKeys.all('user-a') })
  expect(invalidate).not.toHaveBeenCalledWith({ queryKey: planningKeys.all('user-b') })
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.userId = 'user-1'
})

describe('planningKeys', () => {
  it('scopes plans and overview keys to the user', () => {
    expect(planningKeys.plans('user-a')).toEqual(['planning', 'user-a', 'plans'])
    expect(planningKeys.overview('user-a')).toEqual(['planning', 'user-a', 'overview'])
    expect(planningKeys.all('user-a')).not.toEqual(planningKeys.all('user-b'))
  })
})

describe('planning mutation ownership', () => {
  it('useCreatePlan invalidates only the initiating owner', async () => {
    await expectOwnerScopedInvalidation(api.createPlan, useCreatePlan, planInput, plan)
  })

  it('useUpdatePlan invalidates only the initiating owner', async () => {
    await expectOwnerScopedInvalidation(
      api.updatePlan,
      useUpdatePlan,
      { id: 'plan-1', input: planInput },
      plan,
    )
  })

  it('useDeletePlan invalidates only the initiating owner', async () => {
    await expectOwnerScopedInvalidation(api.deletePlan, useDeletePlan, 'plan-1')
  })

  it('useCreatePlanItem invalidates only the initiating owner', async () => {
    await expectOwnerScopedInvalidation(
      api.createPlanItem,
      useCreatePlanItem,
      { planId: 'plan-1', input: planItemInput },
      planItem,
    )
  })

  it('useUpdatePlanItem invalidates only the initiating owner', async () => {
    await expectOwnerScopedInvalidation(
      api.updatePlanItem,
      useUpdatePlanItem,
      { id: 'item-1', patch: { status: 'completed' } },
      planItem,
    )
  })

  it('useDeletePlanItem invalidates only the initiating owner', async () => {
    await expectOwnerScopedInvalidation(api.deletePlanItem, useDeletePlanItem, 'item-1')
  })
})
