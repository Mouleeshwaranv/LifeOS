import { describe, expect, it } from 'vitest'

import { parseEnv } from './env'

const validSource = {
  VITE_SUPABASE_URL: 'https://example.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'a'.repeat(40),
  VITE_APP_ENV: 'development',
  VITE_ENABLE_AI: 'false',
}

describe('parseEnv', () => {
  it('parses a valid environment', () => {
    const env = parseEnv(validSource)

    expect(env.VITE_SUPABASE_URL).toBe('https://example.supabase.co')
    expect(env.VITE_APP_ENV).toBe('development')
    expect(env.VITE_ENABLE_AI).toBe(false)
  })

  it('transforms the AI flag into a boolean', () => {
    expect(parseEnv({ ...validSource, VITE_ENABLE_AI: 'true' }).VITE_ENABLE_AI).toBe(true)
  })

  it('defaults Google auth to disabled', () => {
    expect(parseEnv(validSource).VITE_ENABLE_GOOGLE_AUTH).toBe(false)
  })

  it('transforms the Google auth flag into a boolean', () => {
    expect(
      parseEnv({ ...validSource, VITE_ENABLE_GOOGLE_AUTH: 'true' }).VITE_ENABLE_GOOGLE_AUTH,
    ).toBe(true)
  })

  it('rejects an invalid Google auth flag', () => {
    expect(() => parseEnv({ ...validSource, VITE_ENABLE_GOOGLE_AUTH: 'yes' })).toThrow()
  })

  it('defaults the app environment to development', () => {
    const { VITE_APP_ENV: _ignored, ...withoutAppEnv } = validSource
    expect(parseEnv(withoutAppEnv).VITE_APP_ENV).toBe('development')
  })

  it('rejects an invalid Supabase URL', () => {
    expect(() => parseEnv({ ...validSource, VITE_SUPABASE_URL: 'not-a-url' })).toThrow()
  })

  it('rejects a missing anon key', () => {
    const { VITE_SUPABASE_ANON_KEY: _ignored, ...withoutKey } = validSource
    expect(() => parseEnv(withoutKey)).toThrow()
  })

  it('rejects an unknown app environment', () => {
    expect(() => parseEnv({ ...validSource, VITE_APP_ENV: 'staging-2' })).toThrow()
  })
})
