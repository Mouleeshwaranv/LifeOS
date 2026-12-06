import { Search, X } from 'lucide-react'

import { Button } from '@/components/ui/Button'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'

import { taskSortOptions, type TaskSort } from '../presentation'
import {
  taskDifficulties,
  taskDifficultyLabels,
  taskPriorities,
  taskPriorityLabels,
  taskStatuses,
  taskStatusLabels,
  type TaskDifficulty,
  type TaskFilters,
  type TaskPriority,
  type TaskStatus,
} from '../types'

export interface TaskFiltersBarProps {
  filters: TaskFilters
  sort: TaskSort
  hasFilters: boolean
  onFiltersChange: (filters: TaskFilters) => void
  onSortChange: (sort: TaskSort) => void
  onClear: () => void
}

export function TaskFiltersBar({
  filters,
  sort,
  hasFilters,
  onFiltersChange,
  onSortChange,
  onClear,
}: TaskFiltersBarProps) {
  return (
    <GlassPanel padding="sm" className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="relative sm:col-span-2 lg:col-span-1 xl:col-span-2">
          <Input
            label="Search tasks"
            name="task-search"
            placeholder="Search by title…"
            value={filters.search ?? ''}
            onChange={(event) =>
              onFiltersChange({ ...filters, search: event.target.value || undefined })
            }
            className="pl-9"
          />
          <Search
            className="text-faint pointer-events-none absolute bottom-3.5 left-3 h-4 w-4"
            aria-hidden="true"
          />
        </div>

        <Select
          label="Status"
          value={filters.status ?? 'all'}
          onChange={(event) => {
            const value = event.target.value
            onFiltersChange({
              ...filters,
              status: value === 'all' ? undefined : (value as TaskStatus),
            })
          }}
        >
          <option value="all">All statuses</option>
          {taskStatuses.map((status) => (
            <option key={status} value={status}>
              {taskStatusLabels[status]}
            </option>
          ))}
        </Select>

        <Select
          label="Priority"
          value={filters.priority ?? 'all'}
          onChange={(event) => {
            const value = event.target.value
            onFiltersChange({
              ...filters,
              priority: value === 'all' ? undefined : (value as TaskPriority),
            })
          }}
        >
          <option value="all">All priorities</option>
          {taskPriorities.map((priority) => (
            <option key={priority} value={priority}>
              {taskPriorityLabels[priority]}
            </option>
          ))}
        </Select>

        <Select
          label="Difficulty"
          value={filters.difficulty ?? 'all'}
          onChange={(event) => {
            const value = event.target.value
            onFiltersChange({
              ...filters,
              difficulty: value === 'all' ? undefined : (value as TaskDifficulty),
            })
          }}
        >
          <option value="all">All difficulties</option>
          {taskDifficulties.map((difficulty) => (
            <option key={difficulty} value={difficulty}>
              {taskDifficultyLabels[difficulty]}
            </option>
          ))}
        </Select>

        <Select
          label="Sort"
          value={sort}
          onChange={(event) => onSortChange(event.target.value as TaskSort)}
        >
          {taskSortOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-faint text-xs">
          Filters apply instantly. Use the search field to narrow by title.
        </p>
        <Button variant="ghost" size="sm" onClick={onClear} disabled={!hasFilters}>
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Clear filters
        </Button>
      </div>
    </GlassPanel>
  )
}
