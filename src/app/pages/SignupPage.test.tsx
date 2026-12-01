import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SignupPage } from './SignupPage'

const authState = vi.hoisted(() => ({
  session: null as unknown,
  signUp: vi.fn(),
  resendConfirmation: vi.fn(),
}))

vi.mock('@/app/providers/AuthContext', () => ({ useAuth: () => authState }))

function renderSignup() {
  return render(
    <MemoryRouter initialEntries={['/signup']}>
      <Routes>
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/dashboard" element={<div>Dashboard destination</div>} />
        <Route path="/login" element={<div>Login destination</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

async function fillAndSubmit() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Username'), 'explorer')
  await user.type(screen.getByLabelText('Email'), 'explorer@lifeos.app')
  await user.type(screen.getByLabelText('Password'), 'secret123')
  await user.click(screen.getByRole('button', { name: 'Create account' }))
  return user
}

beforeEach(() => {
  vi.clearAllMocks()
  authState.session = null
  authState.signUp.mockResolvedValue({ error: null, needsEmailConfirmation: true })
  authState.resendConfirmation.mockResolvedValue({ error: null })
})

describe('SignupPage', () => {
  it('asks the user to confirm their email', async () => {
    renderSignup()
    await fillAndSubmit()

    expect(await screen.findByText('Check your inbox')).toBeInTheDocument()
    expect(screen.getByText('explorer@lifeos.app')).toBeInTheDocument()
  })

  it('resends the confirmation email for the entered address', async () => {
    renderSignup()
    const user = await fillAndSubmit()

    await user.click(await screen.findByRole('button', { name: 'Resend confirmation email' }))

    expect(authState.resendConfirmation).toHaveBeenCalledWith('explorer@lifeos.app')
    expect(await screen.findByRole('status')).toHaveTextContent('Sent again')
  })

  it('shows an error when resending fails', async () => {
    authState.resendConfirmation.mockResolvedValue({ error: 'Email rate limit exceeded' })
    renderSignup()
    const user = await fillAndSubmit()

    await user.click(await screen.findByRole('button', { name: 'Resend confirmation email' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Email rate limit exceeded')
  })

  it('navigates straight to the dashboard when no confirmation is needed', async () => {
    authState.signUp.mockResolvedValue({ error: null, needsEmailConfirmation: false })
    renderSignup()
    await fillAndSubmit()

    expect(await screen.findByText('Dashboard destination')).toBeInTheDocument()
  })
})
