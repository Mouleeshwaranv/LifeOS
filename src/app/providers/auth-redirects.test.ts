import { describe, expect, it } from 'vitest'

import { getAuthRedirectUrl, getSafeNextPath } from './auth-redirects'

describe('getAuthRedirectUrl', () => {
  it('builds an absolute callback URL on the provided origin', () => {
    expect(getAuthRedirectUrl('/dashboard', 'http://127.0.0.1:5173')).toBe(
      'http://127.0.0.1:5173/auth/callback?next=%2Fdashboard',
    )
  })

  it('defaults the destination to /dashboard', () => {
    expect(getAuthRedirectUrl(undefined, 'https://lifeos.example')).toBe(
      'https://lifeos.example/auth/callback?next=%2Fdashboard',
    )
  })

  it('supports the password recovery destination', () => {
    expect(getAuthRedirectUrl('/reset-password', 'http://127.0.0.1:5173')).toBe(
      'http://127.0.0.1:5173/auth/callback?next=%2Freset-password',
    )
  })

  it('uses window.location.origin by default', () => {
    expect(getAuthRedirectUrl()).toBe(`${window.location.origin}/auth/callback?next=%2Fdashboard`)
  })
})

describe('getSafeNextPath', () => {
  it('defaults when no destination is provided', () => {
    expect(getSafeNextPath(null)).toBe('/dashboard')
    expect(getSafeNextPath(undefined)).toBe('/dashboard')
    expect(getSafeNextPath('')).toBe('/dashboard')
  })

  it('allows internal paths', () => {
    expect(getSafeNextPath('/dashboard')).toBe('/dashboard')
    expect(getSafeNextPath('/reset-password')).toBe('/reset-password')
  })

  it('rejects absolute, protocol-relative and scheme URLs', () => {
    expect(getSafeNextPath('https://evil.example')).toBe('/dashboard')
    expect(getSafeNextPath('//evil.example')).toBe('/dashboard')
    expect(getSafeNextPath('javascript:alert(1)')).toBe('/dashboard')
  })
})
