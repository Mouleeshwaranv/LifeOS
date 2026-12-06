import { describe, expect, it } from 'vitest'

import { levelForXp, levelProgress, XP_PER_LEVEL, xpProgressFor } from './xp'

describe('levelForXp', () => {
  it('uses 1 + floor(total / 500)', () => {
    expect(XP_PER_LEVEL).toBe(500)
    expect(levelForXp(0)).toBe(1)
    expect(levelForXp(1)).toBe(1)
    expect(levelForXp(499)).toBe(1)
    expect(levelForXp(500)).toBe(2)
    expect(levelForXp(501)).toBe(2)
    expect(levelForXp(999)).toBe(2)
    expect(levelForXp(1000)).toBe(3)
    expect(levelForXp(1499)).toBe(3)
    expect(levelForXp(1500)).toBe(4)
  })

  it('handles large valid totals without losing the boundary', () => {
    expect(levelForXp(2_147_483_647)).toBe(4_294_968)
  })

  it('clamps negative and non-finite totals', () => {
    expect(levelForXp(-100)).toBe(1)
    expect(levelForXp(Number.NaN)).toBe(1)
    expect(levelForXp(Number.POSITIVE_INFINITY)).toBe(1)
    expect(levelForXp(Number.NEGATIVE_INFINITY)).toBe(1)
  })
})

describe('levelProgress', () => {
  it('reports progress inside the current level', () => {
    expect(levelProgress(0)).toEqual({ level: 1, intoLevel: 0, needed: 500, percent: 0 })
    expect(levelProgress(1)).toEqual({ level: 1, intoLevel: 1, needed: 500, percent: 0 })
    expect(levelProgress(250)).toEqual({ level: 1, intoLevel: 250, needed: 500, percent: 50 })
  })

  it('never rounds up to 100% while XP is still required', () => {
    expect(levelProgress(499)).toEqual({ level: 1, intoLevel: 499, needed: 500, percent: 99 })
    expect(levelProgress(999)).toEqual({ level: 2, intoLevel: 499, needed: 500, percent: 99 })
    expect(levelProgress(1499)).toEqual({ level: 3, intoLevel: 499, needed: 500, percent: 99 })
  })

  it('resets progress at a level boundary', () => {
    expect(levelProgress(500)).toEqual({ level: 2, intoLevel: 0, needed: 500, percent: 0 })
    expect(levelProgress(501)).toEqual({ level: 2, intoLevel: 1, needed: 500, percent: 0 })
    expect(levelProgress(750)).toEqual({ level: 2, intoLevel: 250, needed: 500, percent: 50 })
    expect(levelProgress(1000)).toEqual({ level: 3, intoLevel: 0, needed: 500, percent: 0 })
    expect(levelProgress(1500)).toEqual({ level: 4, intoLevel: 0, needed: 500, percent: 0 })
  })

  it('handles large valid totals', () => {
    expect(levelProgress(2_147_483_647)).toEqual({
      level: 4_294_968,
      intoLevel: 147,
      needed: 500,
      percent: 29,
    })
  })

  it('clamps negative and non-finite totals', () => {
    expect(levelProgress(-100)).toEqual({ level: 1, intoLevel: 0, needed: 500, percent: 0 })
    expect(levelProgress(Number.NaN)).toEqual({ level: 1, intoLevel: 0, needed: 500, percent: 0 })
    expect(levelProgress(Number.POSITIVE_INFINITY)).toEqual({
      level: 1,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })
    expect(levelProgress(Number.NEGATIVE_INFINITY)).toEqual({
      level: 1,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })
  })
})

describe('xpProgressFor', () => {
  it('reports progress using the stored level and total XP', () => {
    expect(xpProgressFor(750, 2)).toEqual({
      level: 2,
      expectedLevel: 2,
      isConsistent: true,
      intoLevel: 250,
      needed: 500,
      percent: 50,
    })
  })

  it('reports zero and one XP without a full bar', () => {
    expect(xpProgressFor(0, 1)).toEqual({
      level: 1,
      expectedLevel: 1,
      isConsistent: true,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })

    expect(xpProgressFor(1, 1)).toEqual({
      level: 1,
      expectedLevel: 1,
      isConsistent: true,
      intoLevel: 1,
      needed: 500,
      percent: 0,
    })
  })

  it('never rounds up to 100% while XP is still required', () => {
    expect(xpProgressFor(499, 1)).toEqual({
      level: 1,
      expectedLevel: 1,
      isConsistent: true,
      intoLevel: 499,
      needed: 500,
      percent: 99,
    })

    expect(xpProgressFor(999, 2)).toEqual({
      level: 2,
      expectedLevel: 2,
      isConsistent: true,
      intoLevel: 499,
      needed: 500,
      percent: 99,
    })
  })

  it('advances to the next level and resets progress at a boundary', () => {
    expect(xpProgressFor(500, 2)).toEqual({
      level: 2,
      expectedLevel: 2,
      isConsistent: true,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })

    expect(xpProgressFor(501, 2)).toEqual({
      level: 2,
      expectedLevel: 2,
      isConsistent: true,
      intoLevel: 1,
      needed: 500,
      percent: 0,
    })

    expect(xpProgressFor(1000, 3)).toEqual({
      level: 3,
      expectedLevel: 3,
      isConsistent: true,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })

    expect(xpProgressFor(1500, 4)).toEqual({
      level: 4,
      expectedLevel: 4,
      isConsistent: true,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })
  })

  it('handles large valid totals', () => {
    expect(xpProgressFor(2_147_483_647, 4_294_968)).toEqual({
      level: 4_294_968,
      expectedLevel: 4_294_968,
      isConsistent: true,
      intoLevel: 147,
      needed: 500,
      percent: 29,
    })
  })

  it('flags a stored level that does not match total XP without changing it', () => {
    expect(xpProgressFor(100, 5)).toEqual({
      level: 5,
      expectedLevel: 1,
      isConsistent: false,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })

    expect(xpProgressFor(750, 1)).toEqual({
      level: 1,
      expectedLevel: 2,
      isConsistent: false,
      intoLevel: 500,
      needed: 500,
      percent: 100,
    })
  })

  it('flags an inconsistent stored level when total XP is zero', () => {
    expect(xpProgressFor(0, 5)).toEqual({
      level: 5,
      expectedLevel: 1,
      isConsistent: false,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })
  })

  it('clamps negative and non-finite input', () => {
    expect(xpProgressFor(-100, 0)).toEqual({
      level: 1,
      expectedLevel: 1,
      isConsistent: true,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })

    expect(xpProgressFor(Number.NaN, Number.NaN)).toEqual({
      level: 1,
      expectedLevel: 1,
      isConsistent: true,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })

    expect(xpProgressFor(Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY)).toEqual({
      level: 1,
      expectedLevel: 1,
      isConsistent: true,
      intoLevel: 0,
      needed: 500,
      percent: 0,
    })
  })
})
