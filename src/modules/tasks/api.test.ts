import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  const taskRow = {
    id: 'task-1',
    user_id: 'user-1',
    title: 'Ship foundation',
    description: 'Wire the domain layer.',
    priority: 'high',
    difficulty: 'hard',
    status: 'pending',
    due_at: '2026-12-10T17:00:00+00:00',
    remind_at: '2026-12-10T16:00:00+00:00',
    completed_at: null,
    xp_awarded: 0,
    created_at: '2026-12-01T08:00:00.000Z',
    updated_at: '2026-12-01T08:00:00.000Z',
  }

  type FakeResult = { data: unknown; error: unknown }

  interface FakeBuilder {
    select: ReturnType<typeof vi.fn>
    insert: ReturnType<typeof vi.fn>
    update: ReturnType<typeof vi.fn>
    delete: ReturnType<typeof vi.fn>
    eq: ReturnType<typeof vi.fn>
    ilike: ReturnType<typeof vi.fn>
    order: ReturnType<typeof vi.fn>
    abortSignal: ReturnType<typeof vi.fn>
    single: ReturnType<typeof vi.fn>
    maybeSingle: ReturnType<typeof vi.fn>
    then: (
      resolve: (value: FakeResult) => unknown,
      reject?: (reason: unknown) => unknown,
    ) => Promise<unknown>
  }

  let currentResult: FakeResult = { data: [taskRow], error: null }
  let rpcResult: FakeResult = { data: [{ new_status: 'in_progress' }], error: null }

  function makeBuilder(): FakeBuilder {
    const builder = {} as FakeBuilder
    const chain = () => builder
    const singleResult = () => {
      const { data, error } = currentResult
      return Promise.resolve({
        data: Array.isArray(data) ? (data[0] ?? null) : data,
        error,
      })
    }

    builder.select = vi.fn(chain)
    builder.insert = vi.fn(chain)
    builder.update = vi.fn(chain)
    builder.delete = vi.fn(chain)
    builder.eq = vi.fn(chain)
    builder.ilike = vi.fn(chain)
    builder.order = vi.fn(chain)
    builder.abortSignal = vi.fn(chain)
    builder.single = vi.fn(singleResult)
    builder.maybeSingle = vi.fn(singleResult)
    builder.then = (resolve, reject) => Promise.resolve(currentResult).then(resolve, reject)

    return builder
  }

  const tasksBuilder = makeBuilder()

  return {
    taskRow,
    tasksBuilder,
    setResult: (result: FakeResult) => {
      currentResult = result
    },
    setRpcResult: (result: FakeResult) => {
      rpcResult = result
    },
    getUser: vi.fn(() => Promise.resolve({ data: { user: { id: 'user-1' } }, error: null })),
    from: vi.fn(() => tasksBuilder),
    rpc: vi.fn(() => Promise.resolve(rpcResult)),
  }
})

vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    auth: { getUser: mocks.getUser },
    from: mocks.from,
    rpc: mocks.rpc,
  },
}))

const {
  completeTask,
  createTask,
  deleteTask,
  getTaskById,
  getTasks,
  reopenTask,
  startTask,
  updateTask,
} = await import('./api')

const validInput = {
  title: 'Ship foundation',
  description: 'Wire the domain layer.',
  priority: 'high' as const,
  difficulty: 'hard' as const,
  due_at: '2026-12-10T17:00:00.000Z',
  remind_at: '2026-12-10T16:00:00.000Z',
}

beforeEach(() => {
  mocks.setResult({ data: [mocks.taskRow], error: null })
  mocks.setRpcResult({ data: [{ new_status: 'in_progress' }], error: null })
})

describe('task queries', () => {
  it('lists only the signed-in user tasks and applies filters', async () => {
    const tasks = await getTasks({
      status: 'pending',
      priority: 'high',
      difficulty: 'hard',
      search: 'ship',
    })

    expect(mocks.getUser).toHaveBeenCalled()
    expect(mocks.from).toHaveBeenCalledWith('tasks')
    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('user_id', 'user-1')
    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('status', 'pending')
    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('priority', 'high')
    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('difficulty', 'hard')
    expect(mocks.tasksBuilder.ilike).toHaveBeenCalledWith('title', '%ship%')
    expect(tasks[0]).toMatchObject({
      id: 'task-1',
      status: 'pending',
      priority: 'high',
      difficulty: 'hard',
    })
  })

  it('ignores the all status filter', async () => {
    await getTasks({ status: 'all' })

    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('user_id', 'user-1')
    expect(mocks.tasksBuilder.eq).not.toHaveBeenCalledWith('status', 'all')
  })

  it('loads one task scoped to its owner', async () => {
    mocks.setResult({ data: mocks.taskRow, error: null })

    const task = await getTaskById('task-1')

    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('id', 'task-1')
    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('user_id', 'user-1')
    expect(task.title).toBe('Ship foundation')
  })

  it('reports a missing task', async () => {
    mocks.setResult({ data: null, error: null })

    await expect(getTaskById('missing')).rejects.toThrow('Task not found.')
  })

  it('rejects a read when the session no longer matches the query owner', async () => {
    mocks.setResult({ data: [mocks.taskRow], error: null })
    const readsBefore = mocks.from.mock.calls.length

    await expect(getTasks({}, { expectedUserId: 'user-a' })).rejects.toThrow(
      'Your session changed while data was loading. Please try again.',
    )
    expect(mocks.from.mock.calls.length).toBe(readsBefore)
  })

  it('forwards the abort signal to the Supabase request', async () => {
    const controller = new AbortController()
    mocks.setResult({ data: [mocks.taskRow], error: null })

    await getTasks({}, { signal: controller.signal })

    expect(mocks.tasksBuilder.abortSignal).toHaveBeenCalledWith(controller.signal)
  })
})

describe('task mutations', () => {
  it('creates a task with descriptive fields only', async () => {
    mocks.setResult({ data: mocks.taskRow, error: null })

    await createTask({ ...validInput, title: '  Ship foundation  ' })

    const payload = mocks.tasksBuilder.insert.mock.calls[0]?.[0] as Record<string, unknown>

    expect(payload).toEqual({
      user_id: 'user-1',
      title: 'Ship foundation',
      description: 'Wire the domain layer.',
      priority: 'high',
      difficulty: 'hard',
      due_at: '2026-12-10T17:00:00.000Z',
      remind_at: '2026-12-10T16:00:00.000Z',
    })
    expect(payload).not.toHaveProperty('status')
    expect(payload).not.toHaveProperty('completed_at')
    expect(payload).not.toHaveProperty('xp_awarded')
  })

  it('rejects invalid input before writing', async () => {
    await expect(createTask({ ...validInput, title: '   ' })).rejects.toThrow(
      'Give the task a title.',
    )

    expect(mocks.tasksBuilder.insert).not.toHaveBeenCalled()
  })

  it('updates only descriptive fields and strips protected ones', async () => {
    mocks.setResult({ data: mocks.taskRow, error: null })

    await updateTask('task-1', {
      title: '  Updated title  ',
      due_at: null,
      status: 'completed',
      completed_at: '2026-12-10T10:00:00.000Z',
      xp_awarded: 100,
    } as never)

    const patch = mocks.tasksBuilder.update.mock.calls[0]?.[0] as Record<string, unknown>

    expect(patch).toEqual({ title: 'Updated title', due_at: null })
    expect(patch).not.toHaveProperty('status')
    expect(patch).not.toHaveProperty('completed_at')
    expect(patch).not.toHaveProperty('xp_awarded')
    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('id', 'task-1')
    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('user_id', 'user-1')
  })

  it('deletes a task scoped to its owner and returns the deleted row', async () => {
    mocks.setResult({ data: [{ id: 'task-1' }], error: null })

    await deleteTask('task-1')

    expect(mocks.tasksBuilder.delete).toHaveBeenCalled()
    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('id', 'task-1')
    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('user_id', 'user-1')
    expect(mocks.tasksBuilder.select).toHaveBeenCalledWith('id')
  })

  it('reports a not-found error when no task row was deleted', async () => {
    mocks.setResult({ data: [], error: null })

    await expect(deleteTask('missing')).rejects.toThrow('Task not found.')
    expect(mocks.tasksBuilder.eq).toHaveBeenCalledWith('user_id', 'user-1')
  })

  it('propagates delete errors', async () => {
    mocks.setResult({ data: null, error: { message: 'permission denied' } })

    await expect(deleteTask('task-1')).rejects.toThrow('permission denied')
  })
})

describe('task status commands', () => {
  it('starts a task through the secure RPC', async () => {
    mocks.setRpcResult({ data: [{ new_status: 'in_progress' }], error: null })

    const result = await startTask('task-1')

    expect(mocks.rpc).toHaveBeenCalledWith('start_task', { p_task_id: 'task-1' })
    expect(result).toEqual({ new_status: 'in_progress' })
  })

  it('completes a task through the secure RPC and maps the reward', async () => {
    mocks.setRpcResult({
      data: [{ awarded: 50, xp_total: 150, xp_level: 1, snapshot_xp: 50 }],
      error: null,
    })

    const result = await completeTask('task-1')

    expect(mocks.rpc).toHaveBeenCalledWith('complete_task', { p_task_id: 'task-1' })
    expect(result).toEqual({ awarded: 50, xp_total: 150, xp_level: 1, snapshot_xp: 50 })
  })

  it('reopens a task through the secure RPC', async () => {
    mocks.setRpcResult({ data: [{ new_status: 'pending' }], error: null })

    const result = await reopenTask('task-1')

    expect(mocks.rpc).toHaveBeenCalledWith('reopen_task', { p_task_id: 'task-1' })
    expect(result).toEqual({ new_status: 'pending' })
  })

  it('propagates RPC errors', async () => {
    mocks.setRpcResult({ data: null, error: { message: 'Task not found' } })

    await expect(completeTask('task-1')).rejects.toThrow('Task not found')
  })
})
