import { defineConfig, devices } from '@playwright/test'

import { E2E_BASE_URL, assertLocalAppUrl } from './e2e/fixtures/env'

const isCI = Boolean(process.env.CI)

const baseURL = assertLocalAppUrl(E2E_BASE_URL)

/**
 * Authenticated specs live under e2e/authenticated and are only executed by
 * the chromium-auth project. Smoke projects must stay runnable without
 * Docker, Supabase, or authenticated fixtures.
 */
const authenticatedTestIgnore = '**/authenticated/**'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    // Authenticated sessions persist a Supabase access token in browser
    // storage. Keep tokens out of artifacts: no traces, no video. Failure
    // screenshots may show a local-only account email but never the token.
    trace: 'off',
    video: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: [authenticatedTestIgnore],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chrome',
      testIgnore: [authenticatedTestIgnore],
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'chromium-auth',
      testDir: './e2e/authenticated',
      workers: 1,
      retries: isCI ? 1 : 0,
      use: {
        ...devices['Desktop Chrome'],
        // Session tokens live in browser storage. Auth tests must not produce
        // traces, video, or failure screenshots that could capture them.
        trace: 'off',
        video: 'off',
        screenshot: 'off',
      },
    },
  ],
  webServer: {
    command: 'pnpm dev --mode test --port 4173 --strictPort',
    url: baseURL,
    // Never reuse a developer server: it may be running with a different
    // environment or against a non-local Supabase target.
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
