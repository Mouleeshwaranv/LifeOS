import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { domAnimation, LazyMotion } from 'framer-motion'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { DashboardPage } from './DashboardPage'

const auth = vi.hoisted(() => ({ useAuth: vi.fn() }))
const gamification = vi.hoisted(() => ({ useUserStats: vi.fn() }))

vi.mock('@/app/providers/AuthContext', () => auth)
vi.mock('@/modules/gamification/queries', () => gamification)
vi.mock('@/modules/planning/queries', () => ({
  usePlanningOverview: () => ({ data: undefined }),
}))

const stats = {
  total_xp: 750,
  level: 2,
  current_streak: 3,
  longest_streak: 5,
  last_active_on: '2026-12-03',
}

function statsQuery(overrides: Record<string, unknown> = {}) {
  return {
    data: stats,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    ...overrides,
  }
}

function renderPage() {
  return render(
    <MemoryRouter>
      <LazyMotion features={domAnimation}>
        <DashboardPage />
      </LazyMotion>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.useAuth.mockReturnValue({ profile: { display_name: 'Aarav Mehta' } })
  gamification.useUserStats.mockReturnValue(statsQuery())
})

describe('DashboardPage gamification', () => {
  it('renders real level, XP, streak and progress values', () => {
    renderPage()

    const levelCard = screen.getByText('Level', { selector: 'p' }).parentElement
    expect(levelCard).not.toBeNull()
    expect(within(levelCard!).getByText('2')).toBeInTheDocument()
    expect(within(levelCard!).getByText('Next level at 1000 XP')).toBeInTheDocument()

    const xpCard = screen.getByText('Total XP', { selector: 'p' }).parentElement
    expect(xpCard).not.toBeNull()
    expect(within(xpCard!).getByText('750')).toBeInTheDocument()

    const streakCard = screen.getByText('Current streak', { selector: 'p' }).parentElement
    expect(streakCard).not.toBeNull()
    expect(within(streakCard!).getByText('3 days')).toBeInTheDocument()
    expect(within(streakCard!).getByText('Longest 5 days')).toBeInTheDocument()

    expect(screen.getByText('Level progress')).toBeInTheDocument()
    expect(screen.getByText('Level 2')).toBeInTheDocument()
    expect(screen.getByText('250 / 500 XP')).toBeInTheDocument()
    expect(screen.getByText('50% to level 3')).toBeInTheDocument()
    expect(screen.getByText('250 XP to level 3 · next at 1000 XP')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Level 2 XP progress' })).toHaveAttribute(
      'aria-valuenow',
      '50',
    )
  })

  it('shows a loading state while statistics load', () => {
    gamification.useUserStats.mockReturnValue(
      statsQuery({ data: undefined, isLoading: true }),
    )

    renderPage()

    expect(screen.getByLabelText('Loading XP progress')).toBeInTheDocument()
    expect(screen.getAllByText('Loading stats…').length).toBeGreaterThan(0)
  })

  it('shows an error state with a retry action', async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()

    gamification.useUserStats.mockReturnValue(
      statsQuery({
        data: undefined,
        isError: true,
        error: new Error('network down'),
        refetch,
      }),
    )

    renderPage()

    expect(screen.getByText('Could not load gamification stats')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it('shows an empty state when the statistics row is missing', () => {
    gamification.useUserStats.mockReturnValue(statsQuery({ data: null }))

    renderPage()

    expect(screen.getByText('No gamification stats yet')).toBeInTheDocument()
    expect(screen.getByText(/Complete a task to earn your first XP/)).toBeInTheDocument()
  })

  it('warns when the stored level does not match total XP', () => {
    gamification.useUserStats.mockReturnValue(
      statsQuery({ data: { ...stats, total_xp: 100, level: 5 } }),
    )

    renderPage()

    expect(screen.getByRole('status')).toHaveTextContent(
      'Stored level 5 does not match total XP (expected level 1). Showing the database values unchanged.',
    )
  })
})
