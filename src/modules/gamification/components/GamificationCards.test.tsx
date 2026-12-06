import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { UserStats } from '../types'
import { GamificationCards } from './GamificationCards'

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

function card(label: string): HTMLElement {
  const element = screen.getByText(label, { selector: 'p' }).parentElement

  if (!element) throw new Error(`Missing stat card: ${label}`)

  return element
}

describe('GamificationCards', () => {
  it('shows the level-one boundary for a new account', () => {
    render(<GamificationCards stats={stats()} isLoading={false} isError={false} />)

    expect(within(card('Level')).getByText('1')).toBeInTheDocument()
    expect(within(card('Level')).getByText('Next level at 500 XP')).toBeInTheDocument()
    expect(within(card('Total XP')).getByText('0')).toBeInTheDocument()
  })

  it('pluralizes streak days correctly', () => {
    render(
      <GamificationCards
        stats={stats({ current_streak: 1, longest_streak: 1 })}
        isLoading={false}
        isError={false}
      />,
    )

    expect(within(card('Current streak')).getByText('1 day')).toBeInTheDocument()
    expect(within(card('Current streak')).getByText('Longest 1 day')).toBeInTheDocument()
  })

  it('shows the missing-stats hint when no row exists', () => {
    render(<GamificationCards stats={null} isLoading={false} isError={false} />)

    expect(screen.getAllByText('No stats yet')).toHaveLength(3)
  })
})
