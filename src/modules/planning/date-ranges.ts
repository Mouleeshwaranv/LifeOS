import type { PlanCadence } from './types'

/**
 * Date helpers for planning. Everything is expressed as local calendar dates in
 * `YYYY-MM-DD` form so a plan created in the evening never shifts to another
 * day because of UTC conversion.
 */

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function pad(value: number): string {
  return value.toString().padStart(2, '0')
}

export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseIsoDate(iso: string): Date {
  const [year = 0, month = 1, day = 1] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function isIsoDate(value: string): boolean {
  return DATE_PATTERN.test(value) && !Number.isNaN(parseIsoDate(value).getTime())
}

export function todayIso(now: Date = new Date()): string {
  return toIsoDate(now)
}

export function addDays(iso: string, days: number): string {
  const date = parseIsoDate(iso)
  date.setDate(date.getDate() + days)
  return toIsoDate(date)
}

export function startOfWeek(iso: string, weekStartsOn = 1): string {
  const date = parseIsoDate(iso)
  const diff = (date.getDay() - weekStartsOn + 7) % 7
  date.setDate(date.getDate() - diff)
  return toIsoDate(date)
}

export function endOfWeek(iso: string, weekStartsOn = 1): string {
  return addDays(startOfWeek(iso, weekStartsOn), 6)
}

export function startOfMonth(iso: string): string {
  const date = parseIsoDate(iso)
  return toIsoDate(new Date(date.getFullYear(), date.getMonth(), 1))
}

export function endOfMonth(iso: string): string {
  const date = parseIsoDate(iso)
  return toIsoDate(new Date(date.getFullYear(), date.getMonth() + 1, 0))
}

export function addMonths(iso: string, months: number): string {
  const date = parseIsoDate(iso)
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  return toIsoDate(
    new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), lastDay)),
  )
}

export interface DateRange {
  starts_on: string
  due_on: string
}

/** Sensible default range for each cadence, anchored on a given day. */
export function defaultRange(cadence: PlanCadence, anchorIso: string): DateRange {
  switch (cadence) {
    case 'daily':
      return { starts_on: anchorIso, due_on: anchorIso }
    case 'weekly':
      return { starts_on: anchorIso, due_on: endOfWeek(anchorIso) }
    case 'monthly':
      return { starts_on: anchorIso, due_on: endOfMonth(anchorIso) }
  }
}

export interface CalendarCell {
  iso: string
  inMonth: boolean
  isToday: boolean
}

/** Six-week month grid that always starts on `weekStartsOn` (Monday by default). */
export function monthGrid(anchorIso: string, weekStartsOn = 1): CalendarCell[] {
  const firstDay = startOfMonth(anchorIso)
  const gridStart = startOfWeek(firstDay, weekStartsOn)
  const month = parseIsoDate(anchorIso).getMonth()
  const today = todayIso()

  return Array.from({ length: 42 }, (_, index) => {
    const iso = addDays(gridStart, index)
    return {
      iso,
      inMonth: parseIsoDate(iso).getMonth() === month,
      isToday: iso === today,
    }
  })
}

export function getWeekdayLabels(weekStartsOn = 1, locale = 'en-IN'): string[] {
  const start = startOfWeek(todayIso(), weekStartsOn)
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short' })

  return Array.from({ length: 7 }, (_, index) =>
    formatter.format(parseIsoDate(addDays(start, index))),
  )
}

export function monthLabel(anchorIso: string, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
    parseIsoDate(anchorIso),
  )
}

export function formatDate(iso: string, withYear = false, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
  }).format(parseIsoDate(iso))
}

export function formatLongDate(iso: string, locale = 'en-IN'): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseIsoDate(iso))
}

export function formatDateRange(startsOn: string, dueOn: string, locale = 'en-IN'): string {
  if (startsOn === dueOn) return formatDate(startsOn, true, locale)

  const sameYear = parseIsoDate(startsOn).getFullYear() === parseIsoDate(dueOn).getFullYear()
  return `${formatDate(startsOn, !sameYear, locale)} – ${formatDate(dueOn, true, locale)}`
}

export function isWithin(iso: string, startsOn: string, dueOn: string): boolean {
  return iso >= startsOn && iso <= dueOn
}
