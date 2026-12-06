import type { TaskDifficulty } from './types'

export {
  levelForXp,
  levelProgress,
  XP_PER_LEVEL,
  type LevelProgress,
} from '@/modules/gamification/xp'

/**
 * Client-side mirror of public.task_xp() for previews and labels only.
 * The database recomputes every reward; this table never grants XP.
 */
export const TASK_XP_REWARDS: Record<TaskDifficulty, number> = {
  easy: 10,
  medium: 25,
  hard: 50,
  very_hard: 100,
}

export function xpRewardFor(difficulty: TaskDifficulty): number {
  return TASK_XP_REWARDS[difficulty]
}
