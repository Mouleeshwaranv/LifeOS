import { useLayoutEffect, useRef } from 'react'

import { useAuth } from './AuthContext'

/**
 * Returns a ref holding the currently authenticated user ID.
 *
 * Mutation handlers capture the ID when they start and compare it after every
 * await, so feedback from a mutation started by account A cannot be rendered
 * in account B's session.
 */
export function useActiveUserIdRef() {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const userIdRef = useRef<string | null>(userId)

  useLayoutEffect(() => {
    userIdRef.current = userId
  }, [userId])

  return userIdRef
}
