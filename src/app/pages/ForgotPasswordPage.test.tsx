import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ForgotPasswordPage } from './ForgotPasswordPage'

const authState = vi.hoisted(() => ({
  requestPasswordReset: vi.fn(),
}))

vi.mock('@/app/providers/AuthContext', () => ({ useAuth: () => authState }))

function renderForgotPassword() {
  return render(
    <MemoryRouter initialEntries={['/forgot-password']}>
      <ForgotPasswordPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  authState.requestPasswordReset.mockResolvedValue({ error: null })
})

describe('ForgotPasswordPage', () => {
  it('requests a reset link for the entered email', async () => {
    const user = userEvent.setup()
    renderForgotPassword()

    await user.type(screen.getByLabelText('Email'), 'explorer@lifeos.app')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(authState.requestPasswordReset).toHaveBeenCalledWith('explorer@lifeos.app')
    expect(await screen.findByText('Check your inbox')).toBeInTheDocument()
  })

  it('surfaces an error and keeps the form available', async () => {
    authState.requestPasswordReset.mockResolvedValue({
      error: 'Email rate limit exceeded',
    })
    const user = userEvent.setup()
    renderForgotPassword()

    await user.type(screen.getByLabelText('Email'), 'explorer@lifeos.app')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email rate limit exceeded')
    expect(screen.getByRole('button', { name: 'Send reset link' })).toBeInTheDocument()
  })
})
