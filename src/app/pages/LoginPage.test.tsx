import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE } from '@/app/providers/auth-errors'

import { LoginPage } from './LoginPage'

const authState = vi.hoisted(() => ({
  session: null as unknown,
  googleAuthEnabled: false,
  signInWithPassword: vi.fn(),
  signInWithGoogle: vi.fn(),
}))

vi.mock('@/app/providers/AuthContext', () => ({ useAuth: () => authState }))

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<div>Dashboard destination</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  authState.session = null
  authState.googleAuthEnabled = false
  authState.signInWithPassword.mockResolvedValue({ error: null })
  authState.signInWithGoogle.mockResolvedValue({ error: null })
})

describe('LoginPage', () => {
  it('offers email and password sign-in by default', () => {
    renderLogin()

    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('hides Google when the feature is disabled', () => {
    renderLogin()

    expect(screen.queryByRole('button', { name: /continue with google/i })).not.toBeInTheDocument()
  })

  it('shows Google and requests it only when the feature is enabled', async () => {
    authState.googleAuthEnabled = true
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole('button', { name: /continue with google/i }))

    expect(authState.signInWithGoogle).toHaveBeenCalledTimes(1)
  })

  it('signs in with email and password and redirects', async () => {
    const user = userEvent.setup()
    renderLogin()

    await user.type(screen.getByLabelText('Email'), 'explorer@lifeos.app')
    await user.type(screen.getByLabelText('Password'), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(authState.signInWithPassword).toHaveBeenCalledWith('explorer@lifeos.app', 'secret123')
    await waitFor(() => expect(screen.getByText('Dashboard destination')).toBeInTheDocument())
  })

  it('surfaces a clear message when Google is not configured in Supabase', async () => {
    authState.googleAuthEnabled = true
    authState.signInWithGoogle.mockResolvedValue({
      error: GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE,
    })
    const user = userEvent.setup()
    renderLogin()

    await user.click(screen.getByRole('button', { name: /continue with google/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE,
    )
  })

  it('does not trigger Google on mount', () => {
    authState.googleAuthEnabled = true
    renderLogin()

    expect(authState.signInWithGoogle).not.toHaveBeenCalled()
  })
})
