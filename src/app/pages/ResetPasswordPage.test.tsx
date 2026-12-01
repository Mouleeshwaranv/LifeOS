import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ResetPasswordPage } from './ResetPasswordPage'

const authState = vi.hoisted(() => ({
  session: null as unknown,
  isLoading: false,
  updatePassword: vi.fn(),
}))

vi.mock('@/app/providers/AuthContext', () => ({ useAuth: () => authState }))

function renderResetPassword() {
  return render(
    <MemoryRouter initialEntries={['/reset-password']}>
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/dashboard" element={<div>Dashboard destination</div>} />
        <Route path="/forgot-password" element={<div>Forgot password destination</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  authState.session = { user: { id: 'user-1' } }
  authState.isLoading = false
  authState.updatePassword.mockResolvedValue({ error: null })
})

describe('ResetPasswordPage', () => {
  it('shows a loading state while the session is restored', () => {
    authState.isLoading = true
    renderResetPassword()

    expect(screen.getByText('Checking your link')).toBeInTheDocument()
  })

  it('explains that the link expired without a recovery session', () => {
    authState.session = null
    renderResetPassword()

    expect(screen.getByText('Link expired')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Request a new link' })).toHaveAttribute(
      'href',
      '/forgot-password',
    )
  })

  it('validates the password before calling Supabase', async () => {
    const user = userEvent.setup()
    renderResetPassword()

    await user.type(screen.getByLabelText('New password'), 'short')
    await user.type(screen.getByLabelText('Confirm new password'), 'different')
    await user.click(screen.getByRole('button', { name: 'Update password' }))

    expect(authState.updatePassword).not.toHaveBeenCalled()
    expect(screen.getByText('Use at least 8 characters.')).toBeInTheDocument()
    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
  })

  it('updates the password and lets the user continue to the dashboard', async () => {
    const user = userEvent.setup()
    renderResetPassword()

    await user.type(screen.getByLabelText('New password'), 'new-secret-123')
    await user.type(screen.getByLabelText('Confirm new password'), 'new-secret-123')
    await user.click(screen.getByRole('button', { name: 'Update password' }))

    expect(authState.updatePassword).toHaveBeenCalledWith('new-secret-123')
    expect(await screen.findByText('Password updated')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Go to dashboard' }))
    expect(await screen.findByText('Dashboard destination')).toBeInTheDocument()
  })

  it('surfaces an update error', async () => {
    authState.updatePassword.mockResolvedValue({
      error: 'New password should be different from the old password.',
    })
    const user = userEvent.setup()
    renderResetPassword()

    await user.type(screen.getByLabelText('New password'), 'new-secret-123')
    await user.type(screen.getByLabelText('Confirm new password'), 'new-secret-123')
    await user.click(screen.getByRole('button', { name: 'Update password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'New password should be different from the old password.',
    )
  })
})
