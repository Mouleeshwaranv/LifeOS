import type { QueryClient } from '@tanstack/react-query'

/**
 * First key segment of every query that contains user-owned data.
 * Add a new entry here whenever a module introduces private query data.
 */
export const privateQueryRoots = {
  tasks: 'tasks',
  planning: 'planning',
  userStats: 'user-stats',
} as const

/**
 * Removes every cached query that belongs to a user.
 *
 * `removeQueries` destroys the query and cancels its in-flight fetch, so an old
 * request cannot repopulate a live cache entry after an account transition.
 *
 * The mutation cache is cleared for state hygiene only. TanStack does not cancel
 * an already-running mutation when it is removed from the cache; mutation
 * ownership and UI guards handle those late callbacks separately.
 */
export function clearPrivateQueryCache(queryClient: QueryClient): void {
  for (const root of Object.values(privateQueryRoots)) {
    queryClient.removeQueries({ queryKey: [root] })
  }

  queryClient.getMutationCache().clear()
}
