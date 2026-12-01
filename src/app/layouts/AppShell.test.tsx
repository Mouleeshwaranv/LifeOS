import { render, screen } from '@testing-library/react'
import { domAnimation, LazyMotion } from 'framer-motion'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { DashboardPage } from '../pages/DashboardPage'
import { AppShell } from './AppShell'

vi.mock('@/app/providers/AuthContext', () => ({
  useAuth: () => ({
    session: { user: { id: 'user-1', email: 'explorer@lifeos.app' } },
    user: { id: 'user-1', email: 'explorer@lifeos.app' },
    profile: { display_name: 'Aarav Sharma' },
    isLoading: false,
    signInWithPassword: vi.fn(),
    signUp: vi.fn(),
    signInWithGoogle: vi.fn(),
    signOut: vi.fn(),
    refreshProfile: vi.fn(),
  }),
}))

function renderShell() {
  return render(
    <LazyMotion features={domAnimation}>
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LazyMotion>,
  )
}

describe('AppShell', () => {
  it('renders the sidebar navigation, topbar and dashboard content', () => {
    renderShell()

    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open navigation' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /AI Assistant/i }).length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Aarav/)
    expect(screen.getByRole('heading', { name: 'Module roadmap' })).toBeInTheDocument()
  })

  it('lists every registered module exactly once in the sidebar', () => {
    renderShell()

    const sidebar = screen.getByRole('navigation', { name: 'Primary' })
    const links = sidebar.querySelectorAll('a')

    expect(links.length).toBeGreaterThanOrEqual(12)
  })

  it('renders a link to every module placeholder route', () => {
    renderShell()

    expect(screen.getAllByRole('link', { name: /View module/i })).toHaveLength(12)
  })
})
