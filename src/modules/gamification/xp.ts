/**
 * Shared frontend level math. The database remains authoritative for the
 * stored level and total XP; these helpers only describe and verify them.
 */
export const XP_PER_LEVEL = 500

export interface LevelProgress {
  level: number
  intoLevel: number
  needed: number
  percent: number
}

export interface XpProgress extends LevelProgress {
  expectedLevel: number
  isConsistent: boolean
}

function normalizeXp(totalXp: number): number {
  return Number.isFinite(totalXp) ? Math.max(0, Math.floor(totalXp)) : 0
}

function normalizeLevel(level: number): number {
  return Number.isFinite(level) ? Math.max(1, Math.floor(level)) : 1
}

export function levelForXp(totalXp: number): number {
  return 1 + Math.floor(normalizeXp(totalXp) / XP_PER_LEVEL)
}

/**
 * A full bar belongs only to a completed level. The UI advances to the next
 * level exactly at the boundary, so a consistent row must never round up to
 * 100% while any XP is still required. 100% is therefore reserved for
 * inconsistent data where the stored level is behind the total XP (that case
 * is surfaced by the existing warning).
 */
function percentIntoLevel(intoLevel: number): number {
  if (intoLevel >= XP_PER_LEVEL) return 100
  return Math.min(99, Math.round((intoLevel / XP_PER_LEVEL) * 100))
}

export function levelProgress(totalXp: number): LevelProgress {
  const safeTotal = normalizeXp(totalXp)

  return {
    level: levelForXp(safeTotal),
    intoLevel: safeTotal % XP_PER_LEVEL,
    needed: XP_PER_LEVEL,
    percent: percentIntoLevel(safeTotal % XP_PER_LEVEL),
  }
}

/**
 * Builds the progress shown on the dashboard from the database's stored level
 * and total XP. The stored values are never corrected here; a mismatch is
 * surfaced so the data can be investigated.
 */
export function xpProgressFor(totalXp: number, storedLevel: number): XpProgress {
  const safeTotal = normalizeXp(totalXp)
  const safeLevel = normalizeLevel(storedLevel)
  const expectedLevel = levelForXp(safeTotal)
  const levelStart = (safeLevel - 1) * XP_PER_LEVEL
  const intoLevel = Math.min(XP_PER_LEVEL, Math.max(0, safeTotal - levelStart))

  return {
    level: safeLevel,
    expectedLevel,
    isConsistent: safeLevel === expectedLevel,
    intoLevel,
    needed: XP_PER_LEVEL,
    percent: percentIntoLevel(intoLevel),
  }
}
