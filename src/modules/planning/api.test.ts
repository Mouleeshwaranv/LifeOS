import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const planRow = {
    id: 'plan-1',
    user_id: 'user-1',
    title: 'Deep work week',
    description: 'Protect the mornings.',
    cadence: 'weekly',
    status: 'in_progress',
    priority: 'high',
    starts_on: '2026-12-01',
    due_on: '2026-12-07',
    created_at: '2026-12-01T08:00:00.000Z',
    updated_at: '2026-12-01T08:00:00.000Z',
  }

  const itemRow = {
    id: 'item-1',
    plan_id: 'plan-1',
    user_id: 'user-1',
    title: 'Draft outline',
    description: '',
    kind: 'task',
    status: 'completed',
    priority: 'medium',
    due_on: '2026-12-02',
    position: 0,
    created_at: '2026-12-01T08:00:00.000Z',
    updated_at: '2026-12-01T08:00:00.000Z',
  }

  const secondItemRow = {
    ...itemRow,
    id: 'item-2',
    title: 'Write the plan',
    status: 'planned',
    due_on: null,
    position: 1,
  }

  type FakeResult = { data: unknown; error: unknown }

  interface FakeBuilder {
    select: ReturnType<typeof vi.fn>
    insert: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
    delete: ReturnType<typeof vi.fn>
    eq: ReturnType<typeof vi.fn>
    in: ReturnType<typeof vi.fn>
    order: ReturnType<typeof vi.fn>
    abortSignal: ReturnType<typeof vi.fn>
    single: ReturnType<typeof vi.fn>
    then: (
      resolve: (value: FakeResult) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => Promise<unknown>
  }

  function makeBuilder(result: () => FakeResult): FakeBuilder {
    const builder = {} as FakeBuilder
    const chain = () => builder

    builder.select = vi.fn(chain)
    builder.insert = vi.fn(chain)
    builder.update = vi.fn(chain)
    builder.delete = vi.fn(chain)
    builder.eq = vi.fn(chain)
    builder.in = vi.fn(chain)
    builder.order = vi.fn(chain)
    builder.abortSignal = vi.fn(chain)
    builder.single = vi.fn(() => {
      const { data, error } = result()
      const single = Array.isArray(data) ? (data[0] ?? null) : data
      return Promise.resolve({ data: single, error })
    })
    builder.then = (resolve, reject) => Promise.resolve(result()).then(resolve, reject)

    return builder
  }

  const plansBuilder = makeBuilder(() => ({ data: [planRow], error: null }))
  const itemsBuilder = makeBuilder(() => ({ data: [itemRow, secondItemRow], error: null }))

  return {
    planRow,
    itemRow,
    secondItemRow,
    plansBuilder,
    itemsBuilder,
    getUser: vi.fn(() => Promise.resolve({ data: { user: { id: 'user-1' } }, error: null })),
    from: vi.fn((table: string) => (table === 'plans' ? plansBuilder : itemsBuilder)),
  }
})

vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    auth: { getUser: mocks.getUser },
    from: mocks.from,
  },
}))

const {
  createPlan,
  createPlanItem,
  deletePlan,
  deletePlanItem,
  getPlanningOverview,
  listPlans,
  updatePlan,
  updatePlanItem,
} = await import('./api')

const planInput = {
  title: 'Deep work week',
  description: 'Protect the mornings.',
  cadence: 'weekly' as const,
  status: 'in_progress' as const,
  priority: 'high' as const,
  starts_on: '2026-12-01',
  due_on: '2026-12-07',
}

describe('planning api', () => {
  // Fixed fixture dates need a controlled system date, otherwise the suite
  // expires once wall-clock time moves past them.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 1, 12, 0, 0))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('lists only the signed-in user plans and nests their items', async () => {
    const plans = await listPlans()

    expect(mocks.getUser).toHaveBeenCalled()
    expect(mocks.from).toHaveBeenCalledWith('plans')
    expect(mocks.plansBuilder.eq).toHaveBeenCalledWith('user_id', 'user-1')
    expect(plans).toHaveLength(1)
    expect(plans[0]?.items.map((item) => item.id)).toEqual(['item-1', 'item-2'])
  })

  it('creates a plan owned by the signed-in user', async () => {
    const created = await createPlan(planInput)

    expect(mocks.plansBuilder.insert).toHaveBeenCalledWith({
      ...planInput,
      user_id: 'user-1',
    })
    expect(created.title).toBe('Deep work week')
    expect(created.cadence).toBe('weekly')
  })

  it('updates a plan scoped to its owner', async () => {
    await updatePlan('plan-1', planInput)

    expect(mocks.plansBuilder.update).toHaveBeenCalledWith(planInput)
    expect(mocks.plansBuilder.eq).toHaveBeenCalledWith('id', 'plan-1')
    expect(mocks.plansBuilder.eq).toHaveBeenCalledWith('user_id', 'user-1')
  })

  it('deletes a plan scoped to its owner', async () => {
    await deletePlan('plan-1')

    expect(mocks.plansBuilder.delete).toHaveBeenCalled()
    expect(mocks.plansBuilder.eq).toHaveBeenCalledWith('id', 'plan-1')
    expect(mocks.plansBuilder.eq).toHaveBeenCalledWith('user_id', 'user-1')
  })

  it('creates a plan item attached to both the plan and the user', async () => {
    await createPlanItem('plan-1', {
      title: 'Draft outline',
      description: '',
      kind: 'task',
      status: 'planned',
      priority: 'medium',
      due_on: null,
    })

    expect(mocks.itemsBuilder.insert).toHaveBeenCalledWith({
      title: 'Draft outline',
      description: '',
      kind: 'task',
      status: 'planned',
      priority: 'medium',
      due_on: null,
      plan_id: 'plan-1',
      user_id: 'user-1',
    })
  })

  it('updates and deletes an item scoped to its owner', async () => {
    await updatePlanItem('item-1', { status: 'completed' })
    expect(mocks.itemsBuilder.update).toHaveBeenCalledWith({ status: 'completed' })
    expect(mocks.itemsBuilder.eq).toHaveBeenCalledWith('user_id', 'user-1')

    await deletePlanItem('item-1')
    expect(mocks.itemsBuilder.delete).toHaveBeenCalled()
    expect(mocks.itemsBuilder.eq).toHaveBeenCalledWith('id', 'item-1')
  })

  it('builds a dashboard overview from plans and items', async () => {
    const overview = await getPlanningOverview()

    expect(overview.summary.activePlans).toBe(1)
    expect(overview.summary.totalItems).toBe(2)
    expect(overview.summary.completedItems).toBe(1)
    expect(overview.upcoming[0]?.id).toBe('plan-1')
  })

  it('rejects a read when the session no longer matches the query owner', async () => {
    const readsBefore = mocks.from.mock.calls.length

    await expect(listPlans({ expectedUserId: 'user-a' })).rejects.toThrow(
      'Your session changed while data was loading. Please try again.',
    )
    expect(mocks.from.mock.calls.length).toBe(readsBefore)
  })

  it('forwards the abort signal to both planning requests', async () => {
    const controller = new AbortController()

    await listPlans({ signal: controller.signal })

    expect(mocks.plansBuilder.abortSignal).toHaveBeenCalledWith(controller.signal)
    expect(mocks.itemsBuilder.abortSignal).toHaveBeenCalledWith(controller.signal)
  })
})
