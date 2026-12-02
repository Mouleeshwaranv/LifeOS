import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { PlanWithItems } from '../types'
import { PlanFormDialog } from './PlanFormDialog'

const plan: PlanWithItems = {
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
  items: [],
}

function renderDialog(overrides: Partial<Parameters<typeof PlanFormDialog>[0]> = {}) {
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  const onClose = vi.fn()

  render(<PlanFormDialog onClose={onClose} onSubmit={onSubmit} {...overrides} />)

  return { onSubmit, onClose }
}

describe('PlanFormDialog', () => {
  it('creates a plan with a title and default cadence', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderDialog()

    await user.type(screen.getByLabelText('Title'), 'Deep work week')
    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Deep work week',
        cadence: 'weekly',
        status: 'planned',
        priority: 'medium',
      }),
    )
  })

  it('blocks submit and shows an inline error when the title is empty', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Create plan' }))

    expect(await screen.findByText('Give the plan a title.')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('edits an existing plan and submits the updated title', async () => {
    const user = userEvent.setup()
    const { onSubmit } = renderDialog({ plan })

    const title = screen.getByLabelText('Title')
    expect(title).toHaveValue('Deep work week')

    await user.clear(title)
    await user.type(title, 'Deeper work week')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Deeper work week', status: 'in_progress' }),
      ),
    )
  })

  it('calls onClose when cancelled', async () => {
    const user = userEvent.setup()
    const { onClose } = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
