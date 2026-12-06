import { describe, expect, it } from 'vitest'

import { TASK_XP_REWARDS, xpRewardFor } from './xp'

describe('TASK_XP_REWARDS', () => {
  it('matches the database reward table', () => {
    expect(TASK_XP_REWARDS).toEqual({
      easy: 10,
      medium: 25,
      hard: 50,
      very_hard: 100,
    })
  })

  it('previews the reward for each difficulty', () => {
    expect(xpRewardFor('easy')).toBe(10)
    expect(xpRewardFor('medium')).toBe(25)
    expect(xpRewardFor('hard')).toBe(50)
    expect(xpRewardFor('very_hard')).toBe(100)
  })
})
