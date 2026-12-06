import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Task } from '../types'
import { TaskCard } from './TaskCard'

function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 'task-1',
    user_id: 'user-1',
    title: 'Ship tasks',
    description: 'Build the dashboard.',
    priority: 'high',
    difficulty: 'medium',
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

function renderCard(overrides: Partial<Task> = {}, props: { isBusy?: boolean } = {}) {
  const task = makeTask(overrides)
  const handlers = {
    onEdit: vi.fn(),
    onStart: vi.fn(),
    onComplete: vi.fn(),
    onReopen: vi.fn(),
    onDelete: vi.fn(),
  }

  render(<TaskCard task={task} {...handlers} {...props} />)

  return { task, ...handlers }
}

describe('TaskCard', () => {
  it('shows start and complete actions for a pending task and wires them', async () => {
    const user = userEvent.setup()
    const { task, onStart, onComplete, onEdit, onDelete } = renderCard()

    expect(screen.queryByRole('button', { name: `Reopen ${task.title}` })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: `Start ${task.title}` }))
    await user.click(screen.getByRole('button', { name: `Complete ${task.title}` }))
    await user.click(screen.getByRole('button', { name: `Edit ${task.title}` }))
    await user.click(screen.getByRole('button', { name: `Delete ${task.title}` }))

    expect(onStart).toHaveBeenCalledWith(task)
    expect(onComplete).toHaveBeenCalledWith(task)
    expect(onEdit).toHaveBeenCalledWith(task)
    expect(onDelete).toHaveBeenCalledWith(task)
  })

  it('shows only the complete action for an in-progress task', () => {
    const { task } = renderCard({ status: 'in_progress' })

    expect(screen.queryByRole('button', { name: `Start ${task.title}` })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Complete ${task.title}` })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Reopen ${task.title}` })).not.toBeInTheDocument()
  })

  it('shows the reopen action for a completed task', () => {
    const { task } = renderCard({ status: 'completed', xp_awarded: 25 })

    expect(screen.queryByRole('button', { name: `Start ${task.title}` })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Complete ${task.title}` })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Reopen ${task.title}` })).toBeInTheDocument()
  })

  it('marks overdue unfinished tasks', () => {
    renderCard({ due_at: '2020-01-01T00:00:00.000Z' })

    expect(screen.getByText('Overdue')).toBeInTheDocument()
  })

  it('does not mark a completed task as overdue', () => {
    renderCard({
      status: 'completed',
      due_at: '2020-01-01T00:00:00.000Z',
      xp_awarded: 10,
    })

    expect(screen.queryByText('Overdue')).not.toBeInTheDocument()
  })

  it('shows the estimated reward for an unfinished task', () => {
    renderCard({ difficulty: 'medium', status: 'pending' })

    const xp = screen.getByText('25 XP reward')

    expect(xp).toHaveAttribute('title', 'Estimated reward for this difficulty.')
  })

  it('shows earned XP for a completed task', () => {
    renderCard({ status: 'completed', difficulty: 'hard', xp_awarded: 50 })

    const xp = screen.getByText('50 XP earned')

    expect(xp).toHaveAttribute('title', 'Earned XP is permanent and is never awarded twice.')
  })

  it('shows zero earned XP for a completed task without an award', () => {
    renderCard({ status: 'completed', difficulty: 'hard', xp_awarded: 0 })

    const xp = screen.getByText('0 XP earned')

    expect(xp).toHaveAttribute('title', 'This task was completed without an XP award.')
    expect(screen.queryByText('50 XP reward')).not.toBeInTheDocument()
  })

  it('keeps the earned label when a reopened task has a preserved award', () => {
    renderCard({ status: 'pending', difficulty: 'hard', xp_awarded: 50 })

    expect(screen.getByText('50 XP earned')).toBeInTheDocument()
    expect(screen.queryByText('50 XP reward')).not.toBeInTheDocument()
  })

  it('disables every action while the task is busy', () => {
    const { task } = renderCard({}, { isBusy: true })

    expect(screen.getByRole('button', { name: `Start ${task.title}` })).toBeDisabled()
    expect(screen.getByRole('button', { name: `Complete ${task.title}` })).toBeDisabled()
    expect(screen.getByRole('button', { name: `Edit ${task.title}` })).toBeDisabled()
    expect(screen.getByRole('button', { name: `Delete ${task.title}` })).toBeDisabled()
  })

  it('shows fallbacks for a missing description and due date', () => {
    renderCard({ description: '', due_at: null })

    expect(screen.getByText('No description')).toBeInTheDocument()
    expect(screen.getByText('No due date')).toBeInTheDocument()
  })
})
