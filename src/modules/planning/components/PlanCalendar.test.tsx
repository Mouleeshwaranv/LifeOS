import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { monthLabel, todayIso } from '../date-ranges'
import type { PlanWithItems } from '../types'
import { PlanCalendar } from './PlanCalendar'

const today = todayIso()

const plan: PlanWithItems = {
  id: 'plan-1',
  user_id: 'user-1',
  title: 'Weekly review',
  description: '',
  cadence: 'weekly',
  status: 'planned',
  priority: 'medium',
  starts_on: today,
  due_on: today,
  created_at: '2026-12-01T08:00:00.000Z',
  updated_at: '2026-12-01T08:00:00.000Z',
  items: [],
}

describe('PlanCalendar', () => {
  it('places plans on the days they cover and opens them', async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()

    render(<PlanCalendar plans={[plan]} onCreate={vi.fn()} onOpen={onOpen} />)

    const chip = screen.getByRole('button', { name: /Weekly review/ })
    await user.click(chip)

    expect(onOpen).toHaveBeenCalledWith(plan)
  })

  it('creates a plan from a calendar day', async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(<PlanCalendar plans={[]} onCreate={onCreate} onOpen={vi.fn()} />)

    const day = screen.getAllByRole('button', { name: /^Create a plan on/ })[0]
    await user.click(day!)

    expect(onCreate).toHaveBeenCalledWith(expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/))
  })

  it('navigates between months', async () => {
    const user = userEvent.setup()

    render(<PlanCalendar plans={[]} onCreate={vi.fn()} onOpen={vi.fn()} />)

    expect(screen.getByRole('heading', { name: monthLabel(today) })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next month' }))

    expect(screen.queryByRole('heading', { name: monthLabel(today) })).not.toBeInTheDocument()
  })
})
