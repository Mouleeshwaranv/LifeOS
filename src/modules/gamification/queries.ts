import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useAuth } from '@/app/providers/AuthContext'
import { privateQueryRoots } from '@/lib/query/private-cache'

import { getUserStats } from './api'

export const userStatsKeys = {
  all: (userId: string) => [privateQueryRoots.userStats, userId] as const,
  current: (userId: string) => [...userStatsKeys.all(userId), 'current'] as const,
}

export function useUserStats() {
  const { user } = useAuth()
  const userId = user?.id ?? null

  return useQuery({
    queryKey: userStatsKeys.current(userId ?? 'signed-out'),
    queryFn: ({ signal }) => {
      if (!userId) throw new Error('You need to be signed in to view your statistics.')
      return getUserStats({ signal, expectedUserId: userId })
    },
    enabled: Boolean(userId),
  })
}

export function useInvalidateUserStats() {
  const queryClient = useQueryClient()

  return useCallback(
    async (ownerUserId: string | null) => {
      if (!ownerUserId) return
      await queryClient.invalidateQueries({ queryKey: userStatsKeys.all(ownerUserId) })
    },
    [queryClient],
  )
}
