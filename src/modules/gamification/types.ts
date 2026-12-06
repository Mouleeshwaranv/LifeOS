/**
 * The subset of public.user_stats the dashboard needs. The database owns
 * these values; the client never writes them.
 */
export interface UserStats {
  total_xp: number
  level: number
  current_streak: number
  longest_streak: number
  last_active_on: string | null
}
