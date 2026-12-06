import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion } from 'framer-motion'
import { describe, expect, it, vi } from 'vitest'

import { toLocalDate, toLocalTime } from '../presentation'
import type { Task } from '../types'
import { TaskFormDialog } from './TaskFormDialog'

function renderDialog({
  onSubmit = vi.fn().mockResolvedValue(undefined),
  onClose = vi.fn(),
  ...props
}: Partial<Parameters<typeof TaskFormDialog>[0]> = {}) {
  render(
    <LazyMotion features={domAnimation}>
      <TaskFormDialog onClose={onClose} onSubmit={onSubmit} {...props} />
    </LazyMotion>,
  )

  return { onSubmit, onClose }
}

const existingTask: Task = {
  id: 'task-1',
  user_id: 'user-1',
  title: 'Existing task',
  description: 'Already here.',
  priority: 'high',
  difficulty: 'hard',
  status: 'completed',
  due_at: '2026-12-10T15:30:00.000Z',
  remind_at: null,
  completed_at: '2026-12-09T10:00:00.000Z',
  xp_awarded: 50,
  created_at: '2026-12-01T08:00:00.000Z',
  updated_at: '2026-12-01T08:00:00.000Z',
}

describe('TaskFormDialog', () => {
  it('previews the XP reward and updates it with difficulty', async () => {
    const user = userEvent.setup()
    renderDialog()

    expect(screen.getByText('25 XP')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Difficulty'), 'very_hard')

    expect(screen.getByText('100 XP')).toBeInTheDocument()
  })

  it('submits trimmed values through the create schema', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderDialog()

    await user.type(screen.getByLabelText('Task title'), '  Ship the UI  ')
    await user.type(screen.getByLabelText('Description'), '  Make it feel premium.  ')
    await user.click(screen.getByRole('button', { name: 'Create task' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        title: 'Ship the UI',
        description: 'Make it feel premium.',
        priority: 'medium',
        difficulty: 'medium',
        due_at: null,
        remind_at: null,
      }),
    )
  })

  it('combines separate due and reminder date/time fields', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderDialog()

    await user.type(screen.getByLabelText('Task title'), 'Scheduled task')

    fireEvent.change(screen.getByLabelText('Due date'), {
      target: { value: '2026-12-20' },
    })
    fireEvent.change(screen.getByLabelText('Due time'), {
      target: { value: '15:30' },
    })
    fireEvent.change(screen.getByLabelText('Reminder date'), {
      target: { value: '2026-12-19' },
    })
    fireEvent.change(screen.getByLabelText('Reminder time'), {
      target: { value: '08:15' },
    })

    await user.click(screen.getByRole('button', { name: 'Create task' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          due_at: new Date(2026, 11, 20, 15, 30).toISOString(),
          remind_at: new Date(2026, 11, 19, 8, 15).toISOString(),
        }),
      ),
    )
  })

  it('requires a time when a due date is selected', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderDialog()

    await user.type(screen.getByLabelText('Task title'), 'Scheduled task')
    fireEvent.change(screen.getByLabelText('Due date'), {
      target: { value: '2026-12-20' },
    })
    fireEvent.change(screen.getByLabelText('Due time'), {
      target: { value: '' },
    })

    await user.click(screen.getByRole('button', { name: 'Create task' }))

    expect(await screen.findByText('Choose a time for the due date.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows reminder ordering errors next to the reminder time', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderDialog()

    await user.type(screen.getByLabelText('Task title'), 'Scheduled task')
    fireEvent.change(screen.getByLabelText('Due date'), {
      target: { value: '2026-12-20' },
    })
    fireEvent.change(screen.getByLabelText('Due time'), {
      target: { value: '10:00' },
    })
    fireEvent.change(screen.getByLabelText('Reminder date'), {
      target: { value: '2026-12-21' },
    })
    fireEvent.change(screen.getByLabelText('Reminder time'), {
      target: { value: '10:00' },
    })

    await user.click(screen.getByRole('button', { name: 'Create task' }))

    expect(
      await screen.findByText('The reminder cannot be later than the due date.'),
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('shows a validation error instead of submitting an empty title', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Create task' }))

    expect(await screen.findByText('Give the task a title.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('prefills an existing task and warns about its earned XP', () => {
    renderDialog({ task: existingTask })

    expect(screen.getByRole('heading', { name: 'Edit task' })).toBeInTheDocument()
    expect(screen.getByLabelText('Task title')).toHaveValue('Existing task')
    expect(screen.getByLabelText('Due date')).toHaveValue(toLocalDate(existingTask.due_at))
    expect(screen.getByLabelText('Due time')).toHaveValue(toLocalTime(existingTask.due_at))
    expect(screen.getByText('Original XP earned')).toBeInTheDocument()
    expect(screen.getByText(/editing never awards XP again/i)).toBeInTheDocument()
  })

  it('keeps the original XP when difficulty changes', async () => {
    const user = userEvent.setup()
    renderDialog({ task: existingTask })

    expect(screen.getAllByText('50 XP')).toHaveLength(2)

    await user.selectOptions(screen.getByLabelText('Difficulty'), 'easy')

    expect(screen.getByText('10 XP')).toBeInTheDocument()
    expect(screen.getAllByText('50 XP')).toHaveLength(1)
  })

  it('confirms before discarding unsaved changes', async () => {
    const user = userEvent.setup()
    const { onClose } = renderDialog({ task: existingTask })

    const title = screen.getByLabelText('Task title')
    await user.clear(title)
    await user.type(title, 'Changed title')
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(
      screen.getByRole('heading', { name: 'Discard unsaved changes?' }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Keep editing' }))

    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'Discard unsaved changes?' }),
      ).not.toBeInTheDocument(),
    )
    expect(onClose).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Discard changes' }))

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1))
  })

  it('closes without confirmation when nothing changed', async () => {
    const user = userEvent.setup()
    const { onClose } = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('prevents duplicate submissions while saving', async () => {
    const user = userEvent.setup()
    let resolveSubmit: () => void = () => undefined
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveSubmit = resolve
        }),
    )

    renderDialog({ onSubmit })

    await user.type(screen.getByLabelText('Task title'), 'Save once')
    const saveButton = screen.getByRole('button', { name: 'Create task' })

    await user.click(saveButton)
    await waitFor(() => expect(saveButton).toBeDisabled())
    await user.click(saveButton)

    expect(onSubmit).toHaveBeenCalledTimes(1)

    resolveSubmit()
  })

  it('shows an error when saving fails', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockRejectedValue(new Error('network down'))

    renderDialog({ onSubmit })

    await user.type(screen.getByLabelText('Task title'), 'Failing task')
    await user.click(screen.getByRole('button', { name: 'Create task' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('network down')
    expect(screen.getByRole('button', { name: 'Create task' })).not.toBeDisabled()
  })
})
