import type { UserReadOptions } from '@/lib/query/read-options'
import { supabase } from '@/lib/supabase/client'

import type { UserStats } from './types'

/**
 * Loads the signed-in user's statistics. RLS limits the row to its owner and
 * the explicit user filter keeps the query intent clear. Returns null when the
 * row has not been provisioned yet instead of fabricating zeroed statistics.
 */
export async function getUserStats(options: UserReadOptions = {}): Promise<UserStats | null> {
  const { data: authData, error: authError } = await supabase.auth.getUser()

  if (authError) throw new Error(authError.message)
  if (!authData.user) throw new Error('You need to be signed in to view your statistics.')
  if (options.expectedUserId && authData.user.id !== options.expectedUserId) {
    throw new Error('Your session changed while data was loading. Please try again.')
  }

  let query = supabase
    .from('user_stats')
    .select('total_xp, level, current_streak, longest_streak, last_active_on')
    .eq('user_id', authData.user.id)

  if (options.signal) {
    query = query.abortSignal(options.signal)
  }

  const { data, error } = await query.maybeSingle()

  if (error) throw new Error(error.message)
  if (!data) return null

  return {
    total_xp: data.total_xp,
    level: data.level,
    current_streak: data.current_streak,
    longest_streak: data.longest_streak,
    last_active_on: data.last_active_on,
  }
}
