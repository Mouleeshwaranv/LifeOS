import { render, screen, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AuthCallbackPage } from './AuthCallbackPage'

const authState = vi.hoisted(() => ({
  confirmEmail: vi.fn(),
}))

vi.mock('@/app/providers/AuthContext', () => ({ useAuth: () => authState }))

function renderCallback(entry: string, strict = false) {
  const tree = (
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/dashboard" element={<div>Dashboard destination</div>} />
        <Route path="/reset-password" element={<div>Reset password destination</div>} />
        <Route path="/login" element={<div>Login destination</div>} />
      </Routes>
    </MemoryRouter>
  )

  return render(strict ? <StrictMode>{tree}</StrictMode> : tree)
}

beforeEach(() => {
  vi.clearAllMocks()
  authState.confirmEmail.mockResolvedValue({ error: null })
})

describe('AuthCallbackPage', () => {
  it('verifies a token_hash link and redirects to the dashboard', async () => {
    renderCallback('/auth/callback?token_hash=abc123&type=signup&next=%2Fdashboard')

    await waitFor(() =>
      expect(authState.confirmEmail).toHaveBeenCalledWith({
        tokenHash: 'abc123',
        type: 'signup',
        code: null,
      }),
    )
    expect(await screen.findByText('Dashboard destination')).toBeInTheDocument()
  })

  it('exchanges a PKCE code and redirects to the dashboard', async () => {
    renderCallback('/auth/callback?code=pkce-code&next=%2Fdashboard')

    await waitFor(() =>
      expect(authState.confirmEmail).toHaveBeenCalledWith({
        tokenHash: null,
        type: null,
        code: 'pkce-code',
      }),
    )
    expect(await screen.findByText('Dashboard destination')).toBeInTheDocument()
  })

  it('honours an internal next destination', async () => {
    renderCallback('/auth/callback?token_hash=abc123&type=recovery&next=%2Freset-password')

    expect(await screen.findByText('Reset password destination')).toBeInTheDocument()
  })

  it('routes recovery links to the reset page when next is missing', async () => {
    renderCallback('/auth/callback?token_hash=abc123&type=recovery')

    expect(await screen.findByText('Reset password destination')).toBeInTheDocument()
  })

  it('falls back to the dashboard for an external next destination', async () => {
    renderCallback('/auth/callback?token_hash=abc123&type=signup&next=https%3A%2F%2Fevil.example')

    expect(await screen.findByText('Dashboard destination')).toBeInTheDocument()
  })

  it('surfaces an error returned in the URL without calling Supabase', () => {
    renderCallback(
      '/auth/callback?error_description=Email%20link%20is%20invalid%20or%20has%20expired',
    )

    expect(screen.getByRole('alert')).toHaveTextContent('Email link is invalid or has expired')
    expect(authState.confirmEmail).not.toHaveBeenCalled()
  })

  it('shows the error returned by the auth layer', async () => {
    authState.confirmEmail.mockResolvedValue({
      error: 'This confirmation link is invalid or has expired.',
    })

    renderCallback('/auth/callback?token_hash=abc123&type=signup')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This confirmation link is invalid or has expired.',
    )
  })

  it('exchanges a single-use token exactly once under StrictMode', async () => {
    renderCallback('/auth/callback?token_hash=abc123&type=signup', true)

    await waitFor(() => expect(authState.confirmEmail).toHaveBeenCalledTimes(1))
    expect(await screen.findByText('Dashboard destination')).toBeInTheDocument()
    expect(authState.confirmEmail).toHaveBeenCalledTimes(1)
  })
})
