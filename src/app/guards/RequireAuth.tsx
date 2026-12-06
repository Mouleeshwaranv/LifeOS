import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { useAuth } from '@/app/providers/AuthContext'
import { FullScreenLoader } from '@/components/ui/FullScreenLoader'

export function RequireAuth() {
  const { session, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <FullScreenLoader label="Restoring your session" />
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  // Remount the protected subtree when the identity changes. This clears page
  // and dialog-local state so a late callback from the previous account cannot
  // be rendered in the new account's session.
  return <Outlet key={session.user.id} />
}
