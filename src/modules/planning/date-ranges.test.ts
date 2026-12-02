import { describe, expect, it } from 'vitest'

import {
  addDays,
  addMonths,
  defaultRange,
  endOfMonth,
  endOfWeek,
  formatDateRange,
  isWithin,
  monthGrid,
  parseIsoDate,
  startOfMonth,
  startOfWeek,
  toIsoDate,
  todayIso,
} from './date-ranges'

describe('date-ranges', () => {
  it('formats local dates without UTC drift', () => {
    expect(toIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05')
    expect(toIsoDate(new Date(2026, 11, 31))).toBe('2026-12-31')
    expect(todayIso(new Date(2026, 6, 9))).toBe('2026-07-09')
  })

  it('parses an ISO date into the same local day', () => {
    const date = parseIsoDate('2026-03-04')
    expect(date.getFullYear()).toBe(2026)
    expect(date.getMonth()).toBe(2)
    expect(date.getDate()).toBe(4)
  })

  it('uses Monday as the start of the week by default', () => {
    // 2026-12-01 is a Tuesday.
    expect(startOfWeek('2026-12-01')).toBe('2026-11-30')
    expect(endOfWeek('2026-12-01')).toBe('2026-12-06')
  })

  it('supports a Sunday week start when configured', () => {
    expect(startOfWeek('2026-12-01', 0)).toBe('2026-11-29')
  })

  it('computes month boundaries and grids', () => {
    expect(startOfMonth('2026-02-18')).toBe('2026-02-01')
    expect(endOfMonth('2026-02-18')).toBe('2026-02-28')

    const grid = monthGrid('2026-02-10')
    expect(grid).toHaveLength(42)
    expect(grid[0]?.iso).toBe('2026-01-26')
    expect(grid.some((cell) => cell.iso === '2026-02-28')).toBe(true)
    expect(grid.filter((cell) => cell.inMonth)).toHaveLength(28)
  })

  it('clamps month arithmetic to the last valid day', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28')
    expect(addMonths('2026-03-15', -1)).toBe('2026-02-15')
  })

  it('builds cadence defaults anchored on the chosen day', () => {
    expect(defaultRange('daily', '2026-12-02')).toEqual({
      starts_on: '2026-12-02',
      due_on: '2026-12-02',
    })
    expect(defaultRange('weekly', '2026-12-02')).toEqual({
      starts_on: '2026-12-02',
      due_on: '2026-12-06',
    })
    expect(defaultRange('monthly', '2026-12-02')).toEqual({
      starts_on: '2026-12-02',
      due_on: '2026-12-31',
    })
  })

  it('adds days across month boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })

  it('formats ranges and checks containment', () => {
    expect(formatDateRange('2026-12-02', '2026-12-02')).toContain('2026')
    expect(formatDateRange('2026-12-02', '2026-12-06')).toContain('–')
    expect(isWithin('2026-12-03', '2026-12-01', '2026-12-07')).toBe(true)
    expect(isWithin('2026-12-08', '2026-12-01', '2026-12-07')).toBe(false)
  })
})
