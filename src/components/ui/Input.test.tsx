import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Input } from './Input'

describe('Input', () => {
  it('associates the label with the input', () => {
    render(<Input label="Email" />)
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })

  it('exposes an error to assistive technology', () => {
    render(<Input label="Email" error="Email is required" />)

    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Email is required')
    expect(screen.getByRole('alert')).toHaveTextContent('Email is required')
  })

  it('links a hint when there is no error', () => {
    render(<Input label="Username" hint="3–32 characters" />)

    expect(screen.getByLabelText('Username')).toHaveAccessibleDescription('3–32 characters')
  })
})
