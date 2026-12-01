import { describe, expect, it } from 'vitest'

import { GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE, mapGoogleAuthError } from './auth-errors'

describe('mapGoogleAuthError', () => {
  it('maps the Supabase provider-not-enabled error to actionable copy', () => {
    expect(mapGoogleAuthError('Unsupported provider: provider is not enabled')).toBe(
      GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE,
    )
  })

  it('matches the provider error case-insensitively', () => {
    expect(mapGoogleAuthError('Provider is not enabled')).toBe(
      GOOGLE_PROVIDER_NOT_CONFIGURED_MESSAGE,
    )
  })

  it('passes unrelated errors through unchanged', () => {
    expect(mapGoogleAuthError('Network request failed')).toBe('Network request failed')
  })
})
