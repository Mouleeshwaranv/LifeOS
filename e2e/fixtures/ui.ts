import { randomBytes } from 'node:crypto'

import { expect, type Locator, type Page } from '@playwright/test'

import { signUpThroughUi } from './auth'
import { createUniqueUser, type AuthUser, type AuthUserRole } from './users'

/**
 * A title that cannot collide with another test attempt or another user.
 * Titles are generated inside a test so a retry always receives a new value.
 */
export function uniqueTitle(prefix: string): string {
  return `${prefix} ${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`
}

/**
 * Provisions a disposable user through the real signup UI. This uses one
 * counted auth request (sign-up) and leaves the browser already signed in.
 */
export async function signUpNewUser(page: Page, role: AuthUserRole): Promise<AuthUser> {
  const user = createUniqueUser(role)
  await signUpThroughUi(page, user)
  return user
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Resolves the StatCard container for an exact label. Stat labels render as
 * <p> elements while status badges render as <span>, so a label such as
 * "Completed" cannot collide with a task or plan status badge.
 */
export function statCard(page: Page, label: string): Locator {
  return page
    .locator('p')
    .filter({ hasText: new RegExp(`^${escapeRegExp(label)}$`) })
    .locator('..')
}

export async function expectStat(
  page: Page,
  label: string,
  value: string | number,
  hint?: string,
): Promise<void> {
  const card = statCard(page, label)
  await expect(card.getByText(String(value), { exact: true })).toBeVisible()

  if (hint !== undefined) {
    await expect(card.getByText(hint, { exact: true })).toBeVisible()
  }
}

/**
 * Collects uncaught page errors and console errors. Tests that expect a
 * forced network failure must not use this helper.
 */
export function collectPageErrors(page: Page): string[] {
  const errors: string[] = []

  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  return errors
}
