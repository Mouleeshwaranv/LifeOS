import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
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

function CountedPage() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount((value) => value + 1)}>Count {count}</button>
}

function renderWithCounter(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/dashboard" element={<CountedPage />} />
        </Route>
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

  it('remounts page-local state when the account changes', () => {
    authState.isLoading = false
    authState.session = { user: { id: 'user-1' } }

    const view = renderWithCounter('/dashboard')

    fireEvent.click(screen.getByRole('button', { name: 'Count 0' }))
    expect(screen.getByRole('button', { name: 'Count 1' })).toBeInTheDocument()

    authState.session = { user: { id: 'user-2' } }

    view.rerender(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/dashboard" element={<CountedPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByRole('button', { name: 'Count 0' })).toBeInTheDocument()
  })
})
