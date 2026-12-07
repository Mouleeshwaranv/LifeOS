import {
  EMPTY_STORAGE_STATE,
  expect,
  expectDashboard,
  fillAndSubmitSignIn,
  signInThroughUi,
  signOutThroughUi,
  signUpThroughUi,
  test,
} from '../fixtures/auth'
import { createUniqueUser } from '../fixtures/users'

test.describe('worker storage state', () => {
  test('authenticated access to /login redirects to dashboard', async ({ page }) => {
    await page.goto('/login')
    await expectDashboard(page)
  })
})

test.describe('clean credential flows', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE })

  test('valid sign-in redirects to dashboard', async ({ page, authUser }) => {
    await signInThroughUi(page, authUser)
    await expect(page.getByText(authUser.email, { exact: true })).toBeVisible()
  })

  test('invalid password shows an accessible error and stays on login', async ({
    page,
    authUser,
  }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill(authUser.email)
    await page.getByLabel('Password').fill(`${authUser.password}-wrong`)
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page.getByRole('alert')).toContainText(/invalid/i)
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })

  test('unauthenticated access to /tasks redirects to login', async ({ page }) => {
    await page.goto('/tasks')

    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })

  test('successful sign-in returns to the originally requested route', async ({
    page,
    authUser,
  }) => {
    await page.goto('/tasks')
    await expect(page).toHaveURL(/\/login$/)

    // Do not navigate again here: a full page load would clear location.state.from.
    await fillAndSubmitSignIn(page, authUser)

    await expect(page).toHaveURL(/\/tasks$/)
    await expect(page.getByRole('heading', { name: 'Tasks' })).toBeVisible()
  })

  test('session survives a page reload', async ({ page, authUser }) => {
    await signInThroughUi(page, authUser)
    await expect(page.getByText(authUser.email, { exact: true })).toBeVisible()

    await page.reload()

    await expectDashboard(page)
    await expect(page.getByText(authUser.email, { exact: true })).toBeVisible()
  })

  test('sign-out returns to login', async ({ page, freshUser }) => {
    await signInThroughUi(page, freshUser)
    await signOutThroughUi(page)
  })

  test('protected routes remain blocked after sign-out and reload', async ({ page, freshUser }) => {
    await signInThroughUi(page, freshUser)
    await signOutThroughUi(page)

    for (const protectedPath of ['/tasks', '/dashboard']) {
      await page.goto(protectedPath)
      await expect(page).toHaveURL(/\/login$/)
    }

    await page.reload()
    await expect(page).toHaveURL(/\/login$/)
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
  })

  test('signup through the UI creates a user and reaches dashboard when confirmations are disabled', async ({
    page,
  }) => {
    const user = createUniqueUser('signup')
    await signUpThroughUi(page, user)

    await expect(page.getByText(user.displayName, { exact: true })).toBeVisible()
    await expect(page.getByText(user.email, { exact: true })).toBeVisible()
  })

  test('newly created account can sign out and sign in again', async ({ page }) => {
    const user = createUniqueUser('roundtrip')

    await signUpThroughUi(page, user)
    await signOutThroughUi(page)
    await signInThroughUi(page, user)

    await expect(page.getByText(user.email, { exact: true })).toBeVisible()
  })
})
