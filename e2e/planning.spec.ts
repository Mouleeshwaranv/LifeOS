import { expect, test } from '@playwright/test'

test('planning requires authentication', async ({ page }) => {
  await page.goto('/planning')

  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
})
