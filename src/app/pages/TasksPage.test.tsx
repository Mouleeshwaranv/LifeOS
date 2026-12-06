import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion } from 'framer-motion'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Task } from '@/modules/tasks/types'

import { TasksPage } from './TasksPage'

const hooks = vi.hoisted(() => ({
  useTasks: vi.fn(),
  useCreateTask: vi.fn(),
  useUpdateTask: vi.fn(),
  useDeleteTask: vi.fn(),
  useStartTask: vi.fn(),
  useCompleteTask: vi.fn(),
  useReopenTask: vi.fn(),
}))

const gamificationHooks = vi.hoisted(() => ({
  useUserStats: vi.fn(),
}))

const auth = vi.hoisted(() => ({ userId: 'user-1' as string | null }))

vi.mock('@/modules/tasks/queries', () => hooks)
vi.mock('@/modules/gamification/queries', () => gamificationHooks)
vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => ({ user: auth.userId ? { id: auth.userId } : null }),
}))

const createTask = vi.hoisted(() => vi.fn())
const updateTask = vi.hoisted(() => vi.fn())
const deleteTask = vi.hoisted(() => vi.fn())
const startTask = vi.hoisted(() => vi.fn())
const completeTask = vi.hoisted(() => vi.fn())
const reopenTask = vi.hoisted(() => vi.fn())

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    user_id: 'user-1',
    title: 'Ship tasks',
    description: 'Build the dashboard.',
    priority: 'high',
    difficulty: 'hard',
    status: 'pending',
    due_at: '2026-12-20T10:00:00.000Z',
    remind_at: null,
    completed_at: null,
    xp_awarded: 0,
    created_at: '2026-12-01T08:00:00.000Z',
    updated_at: '2026-12-01T08:00:00.000Z',
    ...overrides,
  }
}

function tasksQuery(overrides: Record<string, unknown> = {}) {
  return {
    data: [
      makeTask(),
      makeTask({
        id: 'task-2',
        title: 'Write report',
        description: 'Summarise the week.',
        priority: 'low',
        difficulty: 'easy',
        status: 'completed',
        due_at: null,
        completed_at: '2026-12-02T10:00:00.000Z',
        xp_awarded: 10,
        created_at: '2026-12-02T08:00:00.000Z',
      }),
    ],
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
      <TasksPage />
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
  vi.clearAllMocks()
  auth.userId = 'user-1'
  hooks.useTasks.mockReturnValue(tasksQuery())
  hooks.useCreateTask.mockReturnValue({ mutateAsync: createTask })
  hooks.useUpdateTask.mockReturnValue({ mutateAsync: updateTask })
  hooks.useDeleteTask.mockReturnValue({ mutateAsync: deleteTask })
  hooks.useStartTask.mockReturnValue({ mutateAsync: startTask })
  hooks.useCompleteTask.mockReturnValue({ mutateAsync: completeTask })
  hooks.useReopenTask.mockReturnValue({ mutateAsync: reopenTask })
  gamificationHooks.useUserStats.mockReturnValue({
    data: {
      total_xp: 750,
      level: 2,
      current_streak: 3,
      longest_streak: 5,
      last_active_on: '2026-12-03',
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  })

  createTask.mockResolvedValue(makeTask())
  updateTask.mockResolvedValue(makeTask())
  deleteTask.mockResolvedValue(undefined)
  startTask.mockResolvedValue({ new_status: 'in_progress' })
  completeTask.mockResolvedValue({
    awarded: 50,
    xp_total: 60,
    xp_level: 1,
    snapshot_xp: 50,
  })
  reopenTask.mockResolvedValue({ new_status: 'pending' })
})

describe('TasksPage', () => {
  it('shows a loading state while tasks are fetched', () => {
    hooks.useTasks.mockReturnValue(tasksQuery({ data: [], isLoading: true }))

    renderPage()

    expect(screen.getByLabelText('Loading tasks')).toBeInTheDocument()
  })

  it('shows the empty state with a create call to action', () => {
    hooks.useTasks.mockReturnValue(tasksQuery({ data: [] }))

    renderPage()

    expect(screen.getByRole('heading', { name: 'Create your first task' })).toBeInTheDocument()
  })

  it('renders real overview statistics and task details', () => {
    renderPage()

    expect(screen.getByText('Ship tasks')).toBeInTheDocument()
    expect(screen.getByText('Write report')).toBeInTheDocument()
    expect(screen.getByText('50 XP reward')).toBeInTheDocument()
    expect(screen.getByText('10 XP earned')).toBeInTheDocument()

    const totalCard = screen.getByText('Total tasks').parentElement
    expect(totalCard).not.toBeNull()
    expect(within(totalCard!).getByText('2')).toBeInTheDocument()

    const completedCard = screen.getByText('Completed', { selector: 'p' }).parentElement
    expect(completedCard).not.toBeNull()
    expect(within(completedCard!).getByText('1')).toBeInTheDocument()

    const xpCard = screen.getByText('Total XP').parentElement
    expect(xpCard).not.toBeNull()
    expect(within(xpCard!).getByText('750')).toBeInTheDocument()
    expect(within(xpCard!).getByText('Level 2')).toBeInTheDocument()
  })

  it('shows a placeholder when user statistics are unavailable', () => {
    gamificationHooks.useUserStats.mockReturnValue({
      data: null,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })

    renderPage()

    const xpCard = screen.getByText('Total XP').parentElement
    expect(xpCard).not.toBeNull()
    expect(within(xpCard!).getByText('—')).toBeInTheDocument()
    expect(within(xpCard!).getByText('Complete a task to start')).toBeInTheDocument()
  })

  it('filters by status and search, then clears the filters', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.selectOptions(screen.getByLabelText('Status'), 'completed')

    expect(screen.getByText('Write report')).toBeInTheDocument()
    expect(screen.queryByText('Ship tasks')).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Status'), 'all')
    await user.type(screen.getByLabelText('Search tasks'), 'ship')

    expect(screen.getByText('Ship tasks')).toBeInTheDocument()
    expect(screen.queryByText('Write report')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(screen.getByText('Write report')).toBeInTheDocument()
  })

  it('shows an empty filtered state', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.selectOptions(screen.getByLabelText('Priority'), 'low')
    await user.selectOptions(screen.getByLabelText('Status'), 'pending')

    expect(screen.getByText('No tasks match those filters')).toBeInTheDocument()
  })

  it('opens the create dialog and previews XP for the chosen difficulty', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'New task' }))

    const dialog = screen.getByRole('dialog')

    expect(screen.getByRole('heading', { name: 'New task' })).toBeInTheDocument()
    expect(screen.getByText('Estimated reward')).toBeInTheDocument()
    expect(screen.getAllByText('25 XP').length).toBeGreaterThan(0)

    await user.selectOptions(within(dialog).getByLabelText('Difficulty'), 'very_hard')

    expect(screen.getByText('100 XP')).toBeInTheDocument()
  })

  it('edits a task through the update mutation and preserves earned XP', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Edit Write report' }))

    const dialog = screen.getByRole('dialog')
    const title = within(dialog).getByLabelText('Task title')
    await user.clear(title)
    await user.type(title, 'Write final report')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(updateTask).toHaveBeenCalled())
    expect(updateTask.mock.calls[0]?.[0]).toMatchObject({
      id: 'task-2',
      input: { title: 'Write final report' },
    })
    expect(screen.getByRole('status')).toHaveTextContent(
      'Task updated. Previously earned XP was preserved.',
    )
  })

  it('starts a task through the secure mutation', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Start Ship tasks' }))

    await waitFor(() => expect(startTask).toHaveBeenCalledWith('task-1'))
    expect(screen.getByRole('status')).toHaveTextContent('Started “Ship tasks”.')
  })

  it('completes a task and reports the XP awarded', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Complete Ship tasks' }))

    await waitFor(() => expect(completeTask).toHaveBeenCalledWith('task-1'))
    expect(screen.getByRole('status')).toHaveTextContent('Completed “Ship tasks” +50 XP.')
  })

  it('does not claim XP when a repeated completion awards zero', async () => {
    const user = userEvent.setup()
    completeTask.mockResolvedValue({
      awarded: 0,
      xp_total: 50,
      xp_level: 1,
      snapshot_xp: 50,
    })

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Complete Ship tasks' }))

    await waitFor(() => expect(completeTask).toHaveBeenCalledWith('task-1'))
    expect(screen.getByRole('status')).toHaveTextContent('Completed “Ship tasks”.')
    expect(screen.getByRole('status')).not.toHaveTextContent('XP')
  })

  it('reopens a completed task', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Reopen Write report' }))

    await waitFor(() => expect(reopenTask).toHaveBeenCalledWith('task-2'))
  })

  it('confirms before deleting a task', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: 'Delete Ship tasks' }))
    expect(screen.getByRole('heading', { name: 'Delete task' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete task' }))

    await waitFor(() => expect(deleteTask).toHaveBeenCalledWith('task-1'))
  })

  it('shows an error with a retry action', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    hooks.useTasks.mockReturnValue(
      tasksQuery({ data: [], isError: true, error: new Error('network down'), refetch }),
    )

    renderPage()

    expect(screen.getByText('Could not load your tasks')).toBeInTheDocument()
    expect(screen.getByText('network down')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('keeps another task busy when one concurrent action finishes', async () => {
    const user = userEvent.setup()
    const first = deferred<{ new_status: 'in_progress' }>()
    const second = deferred<{ new_status: 'in_progress' }>()

    hooks.useTasks.mockReturnValue(
      tasksQuery({
        data: [
          makeTask({ id: 'task-1', title: 'First task' }),
          makeTask({ id: 'task-2', title: 'Second task' }),
        ],
      }),
    )
    startTask.mockImplementation((id: string) => (id === 'task-1' ? first.promise : second.promise))

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Start First task' }))
    await user.click(screen.getByRole('button', { name: 'Start Second task' }))

    await waitFor(() => expect(startTask).toHaveBeenCalledTimes(2))

    first.resolve({ new_status: 'in_progress' })

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Start First task' })).toBeEnabled(),
    )
    expect(screen.getByRole('button', { name: 'Start Second task' })).toBeDisabled()

    second.resolve({ new_status: 'in_progress' })

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Start Second task' })).toBeEnabled(),
    )
  })

  it('prevents duplicate status actions on the same task', async () => {
    const pending = deferred<{ new_status: 'in_progress' }>()
    startTask.mockReturnValue(pending.promise)

    renderPage()

    const start = screen.getByRole('button', { name: 'Start Ship tasks' })
    fireEvent.click(start)
    fireEvent.click(start)

    expect(startTask).toHaveBeenCalledTimes(1)

    pending.resolve({ new_status: 'in_progress' })

    await waitFor(() => expect(start).toBeEnabled())
  })

  it('reports a start failure and re-enables the action', async () => {
    const user = userEvent.setup()
    startTask.mockRejectedValue(new Error('Start failed'))

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Start Ship tasks' }))

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Start failed'))
    expect(screen.getByRole('button', { name: 'Start Ship tasks' })).toBeEnabled()
  })

  it('reports a completion failure and re-enables the action', async () => {
    const user = userEvent.setup()
    completeTask.mockRejectedValue(new Error('Complete failed'))

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Complete Ship tasks' }))

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Complete failed'))
    expect(screen.getByRole('button', { name: 'Complete Ship tasks' })).toBeEnabled()
  })

  it('reports a reopen failure and re-enables the action', async () => {
    const user = userEvent.setup()
    reopenTask.mockRejectedValue(new Error('Reopen failed'))

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Reopen Write report' }))

    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Reopen failed'))
    expect(screen.getByRole('button', { name: 'Reopen Write report' })).toBeEnabled()
  })

  it('disables the delete confirmation while deletion is pending', async () => {
    const user = userEvent.setup()
    const pending = deferred<void>()
    deleteTask.mockReturnValue(pending.promise)

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Delete Ship tasks' }))

    const confirm = screen.getByRole('button', { name: 'Delete task' })
    fireEvent.click(confirm)
    fireEvent.click(confirm)

    expect(deleteTask).toHaveBeenCalledTimes(1)
    expect(confirm).toBeDisabled()
    expect(confirm).toHaveAttribute('aria-busy', 'true')

    pending.resolve()

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('status')).toHaveTextContent('Deleted “Ship tasks”.')
  })

  it('reports a delete failure and recovers the controls', async () => {
    const user = userEvent.setup()
    deleteTask.mockRejectedValue(new Error('Task not found.'))

    renderPage()

    await user.click(screen.getByRole('button', { name: 'Delete Ship tasks' }))
    await user.click(screen.getByRole('button', { name: 'Delete task' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByRole('alert')).toHaveTextContent('Task not found.')
    expect(screen.getByRole('button', { name: 'Delete Ship tasks' })).toBeEnabled()
  })

  it('does not show account A success feedback after switching to account B', async () => {
    const user = userEvent.setup()
    const pending = deferred<{ new_status: 'in_progress' }>()
    startTask.mockReturnValue(pending.promise)

    const view = renderPage()

    await user.click(screen.getByRole('button', { name: 'Start Ship tasks' }))
    await waitFor(() => expect(startTask).toHaveBeenCalledWith('task-1'))

    auth.userId = 'user-2'
    view.rerender(
      <LazyMotion features={domAnimation}>
        <TasksPage />
      </LazyMotion>,
    )

    pending.resolve({ new_status: 'in_progress' })

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Start Ship tasks' })).toBeEnabled(),
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.queryByText('Started “Ship tasks”.')).not.toBeInTheDocument()
  })

  it('does not show account A error feedback after switching to account B', async () => {
    const user = userEvent.setup()
    const pending = deferred<{ new_status: 'in_progress' }>()
    startTask.mockReturnValue(pending.promise)

    const view = renderPage()

    await user.click(screen.getByRole('button', { name: 'Start Ship tasks' }))
    await waitFor(() => expect(startTask).toHaveBeenCalledWith('task-1'))

    auth.userId = 'user-2'
    view.rerender(
      <LazyMotion features={domAnimation}>
        <TasksPage />
      </LazyMotion>,
    )

    pending.reject(new Error('Account A failed'))

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Start Ship tasks' })).toBeEnabled(),
    )
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByText('Account A failed')).not.toBeInTheDocument()
  })

  it('does not show account A delete feedback after switching to account B', async () => {
    const user = userEvent.setup()
    const pending = deferred<void>()
    deleteTask.mockReturnValue(pending.promise)

    const view = renderPage()

    await user.click(screen.getByRole('button', { name: 'Delete Ship tasks' }))
    await user.click(screen.getByRole('button', { name: 'Delete task' }))
    await waitFor(() => expect(deleteTask).toHaveBeenCalledWith('task-1'))

    auth.userId = 'user-2'
    view.rerender(
      <LazyMotion features={domAnimation}>
        <TasksPage />
      </LazyMotion>,
    )

    pending.resolve()

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Delete Ship tasks' })).toBeEnabled(),
    )
    expect(screen.queryByText('Deleted “Ship tasks”.')).not.toBeInTheDocument()
  })
})
