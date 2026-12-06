import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { UserStats } from '../types'
import { XpProgressPanel } from './XpProgressPanel'

function stats(overrides: Partial<UserStats> = {}): UserStats {
  return {
    total_xp: 0,
    level: 1,
    current_streak: 0,
    longest_streak: 0,
    last_active_on: null,
    ...overrides,
  }
}

function panel(value: UserStats | null) {
  return <XpProgressPanel stats={value} isLoading={false} isError={false} />
}

describe('XpProgressPanel', () => {
  it('renders zero progress at the start of level one', () => {
    render(panel(stats()))

    expect(screen.getByText('Level 1')).toBeInTheDocument()
    expect(screen.getByText('0 / 500 XP')).toBeInTheDocument()
    expect(screen.getByText('0% to level 2')).toBeInTheDocument()
    expect(screen.getByText('500 XP to level 2 · next at 500 XP')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Level 1 XP progress' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    )
  })

  it('shows 99% and one XP remaining at 499 XP', () => {
    render(panel(stats({ total_xp: 499 })))

    expect(screen.getByText('499 / 500 XP')).toBeInTheDocument()
    expect(screen.getByText('99% to level 2')).toBeInTheDocument()
    expect(screen.getByText('1 XP to level 2 · next at 500 XP')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Level 1 XP progress' })).toHaveAttribute(
      'aria-valuenow',
      '99',
    )
  })

  it('advances to level two and resets progress at 500 XP', () => {
    render(panel(stats({ total_xp: 500, level: 2 })))

    expect(screen.getByText('Level 2')).toBeInTheDocument()
    expect(screen.getByText('0 / 500 XP')).toBeInTheDocument()
    expect(screen.getByText('0% to level 3')).toBeInTheDocument()
    expect(screen.getByText('500 XP to level 3 · next at 1000 XP')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Level 2 XP progress' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    )
  })

  it('shows one XP into level two at 501 XP', () => {
    render(panel(stats({ total_xp: 501, level: 2 })))

    expect(screen.getByText('1 / 500 XP')).toBeInTheDocument()
    expect(screen.getByText('0% to level 3')).toBeInTheDocument()
    expect(screen.getByText('499 XP to level 3 · next at 1000 XP')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Level 2 XP progress' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    )
  })

  it('handles the 1499 / 1500 boundary', () => {
    const { rerender } = render(panel(stats({ total_xp: 1499, level: 3 })))

    expect(screen.getByText('Level 3')).toBeInTheDocument()
    expect(screen.getByText('499 / 500 XP')).toBeInTheDocument()
    expect(screen.getByText('99% to level 4')).toBeInTheDocument()
    expect(screen.getByText('1 XP to level 4 · next at 1500 XP')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Level 3 XP progress' })).toHaveAttribute(
      'aria-valuenow',
      '99',
    )

    rerender(panel(stats({ total_xp: 1500, level: 4 })))

    expect(screen.getByText('Level 4')).toBeInTheDocument()
    expect(screen.getByText('0 / 500 XP')).toBeInTheDocument()
    expect(screen.getByText('0% to level 5')).toBeInTheDocument()
    expect(screen.getByText('500 XP to level 5 · next at 2000 XP')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Level 4 XP progress' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    )
  })

  it('keeps the stored level and warning when statistics are inconsistent', () => {
    render(panel(stats({ total_xp: 100, level: 5 })))

    expect(screen.getByText('Level 5')).toBeInTheDocument()
    expect(screen.getByText('0 / 500 XP')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Stored level 5 does not match total XP (expected level 1). Showing the database values unchanged.',
    )
  })

  it('renders large consistent totals without overflowing the bar', () => {
    render(panel(stats({ total_xp: 2_147_483_647, level: 4_294_968 })))

    expect(screen.getByText('147 / 500 XP')).toBeInTheDocument()
    expect(screen.getByText('29% to level 4294969')).toBeInTheDocument()
    expect(screen.getByText('353 XP to level 4294969 · next at 2147484000 XP')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Level 4294968 XP progress' })).toHaveAttribute(
      'aria-valuenow',
      '29',
    )
  })
})
