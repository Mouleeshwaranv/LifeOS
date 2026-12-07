import { loadEnv } from 'vite'

/**
 * Authenticated E2E runs may only ever talk to a disposable local Supabase
 * stack. The exact target is part of the contract: plain HTTP, a loopback
 * host, the local API port, and nothing else in the URL.
 *
 * This module is side-effect free at import time. Playwright loads it during
 * configuration and `--list` discovery even when the local stack is stopped.
 */
export const E2E_ENV_MODE = 'test'

export const LOCAL_SUPABASE_PORT = '54321'

export const E2E_BASE_URL = 'http://127.0.0.1:4173'

const LOCAL_SUPABASE_HOSTS = new Set(['127.0.0.1', 'localhost'])

export interface LocalSupabaseEnv {
  url: string
  anonKey: string
}

export class LocalSupabaseConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LocalSupabaseConfigError'
  }
}

export class LocalAppConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LocalAppConfigError'
  }
}

function describeExpectedTarget(): string {
  return 'http://127.0.0.1:54321 (or http://localhost:54321)'
}

/**
 * Validates an absolute URL against the only permitted local Supabase target.
 * Returns the normalised origin so callers compare the same value.
 */
export function assertExactLocalSupabaseUrl(rawUrl: string, source = 'VITE_SUPABASE_URL'): string {
  let parsed: URL

  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new LocalSupabaseConfigError(
      [
        `${source} must be a valid absolute URL.`,
        `  expected: ${describeExpectedTarget()}`,
        `  received: ${JSON.stringify(rawUrl)}`,
        'Refusing to run authenticated E2E against an invalid or non-local Supabase target.',
      ].join('\n'),
    )
  }

  const problems: string[] = []

  if (parsed.protocol !== 'http:') {
    problems.push(`protocol must be "http:" (received "${parsed.protocol}")`)
  }

  if (!LOCAL_SUPABASE_HOSTS.has(parsed.hostname)) {
    problems.push(`hostname must be "127.0.0.1" or "localhost" (received "${parsed.hostname}")`)
  }

  if (parsed.port !== LOCAL_SUPABASE_PORT) {
    problems.push(
      `port must be "${LOCAL_SUPABASE_PORT}" (received "${parsed.port || '(default port)'}")`,
    )
  }

  if (parsed.username !== '' || parsed.password !== '') {
    problems.push('URL must not contain credentials')
  }

  if (parsed.pathname !== '/') {
    problems.push(`pathname must be "/" (received "${parsed.pathname}")`)
  }

  if (parsed.search !== '') {
    problems.push('URL must not contain a query string')
  }

  if (parsed.hash !== '') {
    problems.push('URL must not contain a fragment')
  }

  if (problems.length > 0) {
    throw new LocalSupabaseConfigError(
      [
        `${source} must point at the exact local Supabase API.`,
        `  expected: ${describeExpectedTarget()}`,
        `  received: ${JSON.stringify(rawUrl)}`,
        ...problems.map((problem) => `  - ${problem}`),
        'Refusing to run authenticated E2E against a non-local Supabase target.',
      ].join('\n'),
    )
  }

  return parsed.origin
}

/**
 * Mirrors what the Vite dev server started by Playwright exposes to the app.
 * `prefixes = ''` loads every key, and `loadEnv` gives `process.env` priority
 * over `.env` files.
 */
export function readEffectiveViteEnv(
  mode: string = E2E_ENV_MODE,
  envDir: string = process.cwd(),
): Record<string, string> {
  return loadEnv(mode, envDir, '')
}

/**
 * Resolves and validates the URL the Vite application actually uses. A
 * separate `E2E_SUPABASE_URL`/`E2E_SUPABASE_ANON_KEY` override is allowed only
 * when it is identical to the Vite value, so E2E can never drift onto another
 * Supabase target.
 */
export function resolveLocalSupabaseEnv(
  viteEnv: Record<string, string | undefined> = readEffectiveViteEnv(),
): LocalSupabaseEnv {
  const viteUrl = viteEnv.VITE_SUPABASE_URL?.trim()

  if (!viteUrl) {
    throw new LocalSupabaseConfigError(
      [
        `VITE_SUPABASE_URL is not set for the Playwright Vite server (mode "${E2E_ENV_MODE}").`,
        `  expected: ${describeExpectedTarget()}`,
        'Set VITE_SUPABASE_URL=http://127.0.0.1:54321 in .env.test or the shell.',
      ].join('\n'),
    )
  }

  const url = assertExactLocalSupabaseUrl(viteUrl, 'VITE_SUPABASE_URL')

  const e2eUrl = viteEnv.E2E_SUPABASE_URL?.trim()

  if (e2eUrl) {
    const e2eTarget = assertExactLocalSupabaseUrl(e2eUrl, 'E2E_SUPABASE_URL')

    if (e2eTarget !== url) {
      throw new LocalSupabaseConfigError(
        [
          'E2E_SUPABASE_URL and VITE_SUPABASE_URL must point at the same target.',
          `  VITE_SUPABASE_URL: ${url}`,
          `  E2E_SUPABASE_URL:  ${e2eTarget}`,
          'Remove the override or make it match the URL used by the Vite app.',
        ].join('\n'),
      )
    }
  }

  const anonKey = viteEnv.VITE_SUPABASE_ANON_KEY?.trim()

  if (!anonKey) {
    throw new LocalSupabaseConfigError(
      [
        `VITE_SUPABASE_ANON_KEY is not set for the Playwright Vite server (mode "${E2E_ENV_MODE}").`,
        'Authenticated E2E uses only the public local anon key.',
        'Run `pnpm exec supabase status` and put the anon key in .env.test.',
      ].join('\n'),
    )
  }

  if (anonKey.length < 20) {
    throw new LocalSupabaseConfigError(
      'VITE_SUPABASE_ANON_KEY looks too short to be a Supabase anon key.',
    )
  }

  const e2eAnonKey = viteEnv.E2E_SUPABASE_ANON_KEY?.trim()

  if (e2eAnonKey && e2eAnonKey !== anonKey) {
    throw new LocalSupabaseConfigError(
      'E2E_SUPABASE_ANON_KEY differs from VITE_SUPABASE_ANON_KEY. Remove the override so authenticated E2E uses the same key as the Vite app.',
    )
  }

  return { url, anonKey }
}

export interface ReachabilityOptions {
  timeoutMs?: number
}

/**
 * Fails loudly with an actionable message when the disposable local stack is
 * not running. Never skip: a stopped backend is a configuration error.
 */
export async function assertLocalSupabaseReachable(
  env: LocalSupabaseEnv = resolveLocalSupabaseEnv(),
  options: ReachabilityOptions = {},
): Promise<void> {
  const { timeoutMs = 5_000 } = options
  // Re-validate even when callers pass a manually constructed env object, so
  // no code path can reach a non-local Supabase target.
  const target = assertExactLocalSupabaseUrl(env.url)
  const healthUrl = `${target}/auth/v1/health`
  const startupHint = [
    'Local Supabase is required for authenticated E2E tests.',
    'Start and reset a disposable local stack, then rerun:',
    '  pnpm db:start',
    '  pnpm db:reset',
    '  pnpm test:e2e:auth',
    'Unauthenticated smoke tests do not need Docker or Supabase:',
    '  pnpm test:e2e:smoke',
  ].join('\n')

  let response: Response

  try {
    response = await fetch(healthUrl, {
      headers: { apikey: env.anonKey },
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)

    throw new LocalSupabaseConfigError(
      [`Local Supabase is not reachable at ${target} (${reason}).`, '', startupHint].join('\n'),
    )
  }

  if (response.status === 401 || response.status === 403) {
    throw new LocalSupabaseConfigError(
      [
        `Local Supabase rejected the anon key at ${healthUrl} (HTTP ${response.status}).`,
        'Confirm VITE_SUPABASE_ANON_KEY matches the running local stack:',
        '  pnpm exec supabase status',
      ].join('\n'),
    )
  }

  if (!response.ok) {
    throw new LocalSupabaseConfigError(
      [
        `Local Supabase health check failed at ${healthUrl} (HTTP ${response.status}).`,
        '',
        startupHint,
      ].join('\n'),
    )
  }
}

/**
 * Authenticated browser tests may only ever drive the dedicated local Vite
 * server. The port is reserved for Playwright and must not be a developer
 * preview server that could have a different environment.
 */
export function assertLocalAppUrl(rawUrl: string, source = 'E2E_BASE_URL'): string {
  const expected = new URL(E2E_BASE_URL)
  let parsed: URL

  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new LocalAppConfigError(
      [
        `${source} must be a valid absolute URL.`,
        `  expected: ${E2E_BASE_URL}`,
        `  received: ${JSON.stringify(rawUrl)}`,
        'Refusing to run browser tests against an invalid application URL.',
      ].join('\n'),
    )
  }

  const problems: string[] = []

  if (parsed.protocol !== 'http:') {
    problems.push(`protocol must be "http:" (received "${parsed.protocol}")`)
  }

  if (parsed.hostname !== expected.hostname) {
    problems.push(`hostname must be "${expected.hostname}" (received "${parsed.hostname}")`)
  }

  if (parsed.port !== expected.port) {
    problems.push(`port must be "${expected.port}" (received "${parsed.port || '(default port)'}")`)
  }

  if (parsed.username !== '' || parsed.password !== '') {
    problems.push('URL must not contain credentials')
  }

  if (parsed.pathname !== '/') {
    problems.push(`pathname must be "/" (received "${parsed.pathname}")`)
  }

  if (parsed.search !== '') {
    problems.push('URL must not contain a query string')
  }

  if (parsed.hash !== '') {
    problems.push('URL must not contain a fragment')
  }

  if (problems.length > 0) {
    throw new LocalAppConfigError(
      [
        `${source} must point at the exact local Playwright application URL.`,
        `  expected: ${E2E_BASE_URL}`,
        `  received: ${JSON.stringify(rawUrl)}`,
        ...problems.map((problem) => `  - ${problem}`),
        'Refusing to run browser tests against a non-test application URL.',
      ].join('\n'),
    )
  }

  return parsed.origin
}
