import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { emptyTaskSummary, type TaskSummary } from '../presentation'
import { TaskStats } from './TaskStats'

const summary: TaskSummary = {
  total: 4,
  pending: 2,
  in_progress: 1,
  completed: 1,
  xpEarned: 85,
  overdue: 1,
}

function card(label: string): HTMLElement {
  const element = screen.getByText(label, { selector: 'p' }).parentElement

  if (!element) throw new Error(`Missing stat card: ${label}`)

  return element
}

describe('TaskStats', () => {
  it('renders task counts, overdue totals and the current level', () => {
    render(<TaskStats summary={summary} totalXp={750} level={2} />)

    expect(within(card('Total tasks')).getByText('4')).toBeInTheDocument()
    expect(within(card('Total tasks')).getByText('1 overdue')).toBeInTheDocument()
    expect(within(card('Pending')).getByText('2')).toBeInTheDocument()
    expect(within(card('In progress')).getByText('1')).toBeInTheDocument()
    expect(within(card('Completed')).getByText('1')).toBeInTheDocument()
    expect(within(card('Total XP')).getByText('750')).toBeInTheDocument()
    expect(within(card('Total XP')).getByText('Level 2')).toBeInTheDocument()
  })

  it('shows a loading hint while lifetime stats load', () => {
    render(<TaskStats summary={emptyTaskSummary} isStatsLoading />)

    expect(within(card('Total XP')).getByText('—')).toBeInTheDocument()
    expect(within(card('Total XP')).getByText('Loading lifetime XP')).toBeInTheDocument()
  })

  it('shows an unavailable hint when stats fail', () => {
    render(<TaskStats summary={emptyTaskSummary} isStatsError />)

    expect(within(card('Total XP')).getByText('Stats unavailable')).toBeInTheDocument()
  })

  it('prompts for the first completion when no stats row exists', () => {
    render(<TaskStats summary={emptyTaskSummary} />)

    expect(within(card('Total XP')).getByText('—')).toBeInTheDocument()
    expect(within(card('Total XP')).getByText('Complete a task to start')).toBeInTheDocument()
  })

  it('labels lifetime XP when the level is not provided', () => {
    render(<TaskStats summary={emptyTaskSummary} totalXp={750} />)

    expect(within(card('Total XP')).getByText('Lifetime XP')).toBeInTheDocument()
  })
})
