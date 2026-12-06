import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

import { hasActiveTaskFilters, type TaskSort } from '../presentation'
import type { TaskFilters } from '../types'
import { TaskFiltersBar } from './TaskFiltersBar'

interface HarnessProps {
  initialFilters?: TaskFilters
  initialSort?: TaskSort
}

function Harness({ initialFilters = {}, initialSort = 'due_asc' }: HarnessProps) {
  const [filters, setFilters] = useState<TaskFilters>(initialFilters)
  const [sort, setSort] = useState<TaskSort>(initialSort)

  return (
    <div>
      <TaskFiltersBar
        filters={filters}
        sort={sort}
        hasFilters={hasActiveTaskFilters(filters)}
        onFiltersChange={setFilters}
        onSortChange={setSort}
        onClear={() => setFilters({})}
      />
      <output data-testid="filters">{JSON.stringify(filters)}</output>
      <output data-testid="sort">{sort}</output>
    </div>
  )
}

describe('TaskFiltersBar', () => {
  it('updates the search filter and clears all filters', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const search = screen.getByLabelText('Search tasks')
    const clear = screen.getByRole('button', { name: 'Clear filters' })

    expect(clear).toBeDisabled()

    await user.type(search, 'Report')

    expect(search).toHaveValue('Report')
    expect(screen.getByTestId('filters')).toHaveTextContent('"search":"Report"')
    expect(clear).toBeEnabled()

    await user.click(clear)

    expect(search).toHaveValue('')
    expect(screen.getByTestId('filters')).toHaveTextContent('{}')
    expect(clear).toBeDisabled()
  })

  it('maps the all options back to undefined filters', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const filters = screen.getByTestId('filters')

    await user.selectOptions(screen.getByLabelText('Status'), 'completed')
    expect(filters).toHaveTextContent('"status":"completed"')

    await user.selectOptions(screen.getByLabelText('Status'), 'all')
    expect(filters).not.toHaveTextContent('"status"')

    await user.selectOptions(screen.getByLabelText('Priority'), 'high')
    expect(filters).toHaveTextContent('"priority":"high"')

    await user.selectOptions(screen.getByLabelText('Priority'), 'all')
    expect(filters).not.toHaveTextContent('"priority"')

    await user.selectOptions(screen.getByLabelText('Difficulty'), 'hard')
    expect(filters).toHaveTextContent('"difficulty":"hard"')

    await user.selectOptions(screen.getByLabelText('Difficulty'), 'all')
    expect(filters).not.toHaveTextContent('"difficulty"')
  })

  it('changes the sort option', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    await user.selectOptions(screen.getByLabelText('Sort'), 'created_desc')

    expect(screen.getByTestId('sort')).toHaveTextContent('created_desc')
  })

  it('enables clear when a filter is already active', () => {
    render(<Harness initialFilters={{ priority: 'high' }} />)

    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeEnabled()
  })
})
