import { createClient } from '@supabase/supabase-js'
import { expect, test as base, type Page } from '@playwright/test'
import { mkdir, readFile, rm } from 'node:fs/promises'
import path from 'node:path'

import {
  E2E_BASE_URL,
  assertLocalAppUrl,
  assertLocalSupabaseReachable,
  resolveLocalSupabaseEnv,
  type LocalSupabaseEnv,
} from './env'
import { createUniqueUser, type AuthUser } from './users'

export const EMPTY_STORAGE_STATE = { cookies: [], origins: [] }

interface SavedStorageState {
  cookies?: Array<{ domain?: string }>
  origins?: Array<{ origin?: string }>
}

type TestFixtures = {
  freshUser: AuthUser
}

type WorkerFixtures = {
  authUser: AuthUser
  authStatePath: string
}

function assertLocalUser(user: AuthUser): void {
  if (!user.email || !user.username || !user.password || !user.displayName) {
    throw new Error('E2E user generation produced an incomplete user.')
  }
}

async function createUserViaApi(user: AuthUser, env?: LocalSupabaseEnv): Promise<void> {
  assertLocalUser(user)
  assertLocalAppUrl(E2E_BASE_URL)

  const target = env ?? resolveLocalSupabaseEnv()
  await assertLocalSupabaseReachable(target)

  const client = createClient(target.url, target.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })

  const { data, error } = await client.auth.signUp({
    email: user.email,
    password: user.password,
    options: {
      data: {
        username: user.username,
        full_name: user.displayName,
      },
    },
  })

  if (error) {
    throw new Error(`E2E user provisioning failed: ${error.message}`)
  }

  if (!data.user || !data.session) {
    throw new Error(
      'Local auth did not return a session. Authenticated E2E requires email confirmations to be disabled.',
    )
  }
}

async function assertLocalStorageState(statePath: string): Promise<void> {
  const raw = await readFile(statePath, 'utf8')
  let parsed: SavedStorageState

  try {
    parsed = JSON.parse(raw) as SavedStorageState
  } catch {
    throw new Error('Saved authenticated storage state was not valid JSON.')
  }

  const origins = parsed.origins ?? []
  if (origins.length === 0 || origins.some((entry) => entry.origin !== E2E_BASE_URL)) {
    throw new Error(
      `Saved authenticated storage state did not belong to ${E2E_BASE_URL}. Refusing to reuse it.`,
    )
  }

  const cookies = parsed.cookies ?? []
  if (cookies.some((cookie) => cookie.domain !== '127.0.0.1')) {
    throw new Error(
      'Saved authenticated storage state contained a non-local cookie domain. Refusing to reuse it.',
    )
  }
}

export async function expectDashboard(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/dashboard$/)
  await expect(page.getByRole('heading', { name: 'Foundation verified' })).toBeVisible()
}

export async function fillAndSubmitSignIn(page: Page, user: AuthUser): Promise<void> {
  assertLocalAppUrl(E2E_BASE_URL)
  await assertLocalSupabaseReachable()
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

export async function signInThroughUi(page: Page, user: AuthUser): Promise<void> {
  assertLocalAppUrl(E2E_BASE_URL)
  await page.goto('/login')
  await fillAndSubmitSignIn(page, user)
  await expectDashboard(page)
}

export async function signUpThroughUi(page: Page, user: AuthUser): Promise<void> {
  assertLocalAppUrl(E2E_BASE_URL)
  await assertLocalSupabaseReachable()
  await page.goto('/signup')
  await page.getByLabel('Display name').fill(user.displayName)
  await page.getByLabel('Username').fill(user.username)
  await page.getByLabel('Email').fill(user.email)
  await page.getByLabel('Password').fill(user.password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expectDashboard(page)
}

export async function signOutThroughUi(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  /**
   * The shared worker user is provisioned once through the public local anon
   * API. It is never signed out by a test.
   */
  authUser: [
    // Playwright requires a destructuring pattern; this worker fixture needs no
    // other fixture values.
    // eslint-disable-next-line no-empty-pattern
    async ({}, provide) => {
      const user = createUniqueUser('worker')
      await createUserViaApi(user)
      await provide(user)
    },
    { scope: 'worker' },
  ],

  /**
   * A saved browser session for tests that need to arrive already
   * authenticated. The real login UI is used so the state is exactly what the
   * application produces.
   */
  authStatePath: [
    async ({ browser, authUser }, provide, workerInfo) => {
      assertLocalAppUrl(E2E_BASE_URL)

      const stateDir = path.join(process.cwd(), 'e2e', '.auth')
      const statePath = path.join(
        stateDir,
        `worker-${workerInfo.parallelIndex}-${process.pid}.json`,
      )

      await mkdir(stateDir, { recursive: true })

      const context = await browser.newContext({ baseURL: E2E_BASE_URL })

      try {
        const page = await context.newPage()
        await signInThroughUi(page, authUser)
        await context.storageState({ path: statePath })
        await assertLocalStorageState(statePath)
        await provide(statePath)
      } finally {
        await context.close().catch(() => {})
        await rm(statePath, { force: true }).catch(() => {})
      }
    },
    { scope: 'worker' },
  ],

  /**
   * Point Playwright's built-in per-test storageState at the worker session.
   * Tests that must start signed out override this with EMPTY_STORAGE_STATE.
   */
  storageState: async ({ authStatePath }, provide) => {
    await provide(authStatePath)
  },

  /**
   * A disposable user for flows that sign in and then sign out. Test-scoped
   * means every retry gets a fresh account and cannot disturb worker state.
   */
  freshUser:
    // eslint-disable-next-line no-empty-pattern
    async ({}, provide) => {
      const user = createUniqueUser('fresh')
      await createUserViaApi(user)
      await provide(user)
    },
})

/**
 * Every authenticated test verifies the local application target and backend
 * before touching the browser. A stopped stack fails loudly; it never skips.
 */
test.beforeEach(async () => {
  assertLocalAppUrl(E2E_BASE_URL)
  await assertLocalSupabaseReachable()
})

export { expect }
