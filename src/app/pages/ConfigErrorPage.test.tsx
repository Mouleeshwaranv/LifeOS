import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ConfigErrorPage } from './ConfigErrorPage'

describe('ConfigErrorPage', () => {
  it('explains how to fix missing environment variables', () => {
    render(<ConfigErrorPage message="VITE_SUPABASE_URL: Required" />)

    expect(screen.getByRole('heading', { name: 'Configuration required' })).toBeInTheDocument()
    expect(screen.getByText('.env.local')).toBeInTheDocument()
    expect(screen.getByText('VITE_SUPABASE_URL: Required')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
  })
})
