import { createClient } from '@supabase/supabase-js'

import { getEnv } from '@/config/env'

import type { Database } from './types.gen'

const env = getEnv()

/**
 * Browser Supabase client. Uses the public anon key plus the signed-in user's
 * JWT. Every table is protected by Row Level Security.
 */
export const supabase = createClient<Database>(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // AuthCallbackPage exchanges codes/tokens explicitly so the flow is
    // deterministic and errors can be surfaced instead of silently ignored.
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
  global: {
    headers: {
      'x-application-name': 'lifeos',
    },
  },
})

export type SupabaseClient = typeof supabase
