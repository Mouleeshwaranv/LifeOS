import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { RequireAuth } from './RequireAuth'

const authState = vi.hoisted(() => ({
  session: null as unknown,
  isLoading: false,
}))

vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => authState,
}))

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/dashboard" element={<div>Private dashboard</div>} />
        </Route>
        <Route path="/login" element={<div>Login screen</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RequireAuth', () => {
  it('shows a loader while the session is being restored', () => {
    authState.isLoading = true
    authState.session = null

    renderAt('/dashboard')

    expect(screen.getByText('Restoring your session…')).toBeInTheDocument()
  })

  it('redirects unauthenticated visitors to login', () => {
    authState.isLoading = false
    authState.session = null

    renderAt('/dashboard')

    expect(screen.getByText('Login screen')).toBeInTheDocument()
  })

  it('renders the protected outlet for authenticated users', () => {
    authState.isLoading = false
    authState.session = { user: { id: 'user-1' } }

    renderAt('/dashboard')

    expect(screen.getByText('Private dashboard')).toBeInTheDocument()
  })
})
