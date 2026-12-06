import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion } from 'framer-motion'
import { describe, expect, it, vi } from 'vitest'

import type { Task } from '../types'
import { TaskList } from './TaskList'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    user_id: 'user-1',
    title: 'First task',
    description: '',
    priority: 'medium',
    difficulty: 'medium',
    status: 'pending',
    due_at: null,
    remind_at: null,
    completed_at: null,
    xp_awarded: 0,
    created_at: '2026-12-01T08:00:00.000Z',
    updated_at: '2026-12-01T08:00:00.000Z',
    ...overrides,
  }
}

function renderList(tasks: Task[], busyTaskIds: ReadonlySet<string> = new Set<string>()) {
  const handlers = {
    onEdit: vi.fn(),
    onStart: vi.fn(),
    onComplete: vi.fn(),
    onReopen: vi.fn(),
    onDelete: vi.fn(),
  }

  render(
    <LazyMotion features={domAnimation}>
      <TaskList tasks={tasks} busyTaskIds={busyTaskIds} {...handlers} />
    </LazyMotion>,
  )

  return handlers
}

describe('TaskList', () => {
  it('renders the list and only disables the busy task', () => {
    const first = makeTask({ id: 'task-1', title: 'First task' })
    const second = makeTask({ id: 'task-2', title: 'Second task', status: 'in_progress' })

    renderList([first, second], new Set(['task-1']))

    expect(screen.getByRole('list', { name: 'Tasks' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start First task' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Complete First task' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Complete Second task' })).toBeEnabled()
  })

  it('forwards card actions to the caller', async () => {
    const user = userEvent.setup()
    const task = makeTask({ id: 'task-1', title: 'First task' })
    const handlers = renderList([task])

    await user.click(screen.getByRole('button', { name: 'Edit First task' }))

    expect(handlers.onEdit).toHaveBeenCalledWith(task)
  })

  it('renders an empty labelled list when there are no tasks', () => {
    renderList([])

    expect(screen.getByRole('list', { name: 'Tasks' })).toBeEmptyDOMElement()
  })
})
