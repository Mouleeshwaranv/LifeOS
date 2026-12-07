import { expect, type Locator, type Page } from '@playwright/test'

export type PlanStatusInput = 'planned' | 'in_progress' | 'completed' | 'cancelled'

export async function openPlanning(page: Page): Promise<void> {
  await page.goto('/planning')
  await expect(page.getByRole('heading', { name: 'Planning', level: 1 })).toBeVisible()
}

export async function openNewPlanDialog(page: Page): Promise<Locator> {
  // The header action and the empty-state action share the same name.
  await page.getByRole('button', { name: 'New plan' }).first().click()

  const dialog = page.getByRole('dialog', { name: 'New plan' })
  await expect(dialog).toBeVisible()
  return dialog
}

/**
 * The plan panel is the third ancestor of the title heading:
 * h3 -> title column -> card header -> GlassPanel root.
 */
export function planCard(page: Page, title: string): Locator {
  return page.getByRole('heading', { name: title, exact: true }).locator('xpath=../../..')
}

export async function createPlanViaUi(
  page: Page,
  input: { title: string; description?: string },
): Promise<void> {
  const dialog = await openNewPlanDialog(page)
  await dialog.getByLabel('Title').fill(input.title)

  if (input.description !== undefined) {
    await dialog.getByLabel('Description').fill(input.description)
  }

  await dialog.getByRole('button', { name: 'Create plan' }).click()
  await expect(page.getByRole('status')).toContainText('Plan created.')
  await expect(planCard(page, input.title)).toBeVisible()
}

export async function editPlanViaUi(
  page: Page,
  currentTitle: string,
  nextTitle: string,
  status?: PlanStatusInput,
): Promise<void> {
  await page.getByRole('button', { name: `Edit ${currentTitle}` }).click()

  const dialog = page.getByRole('dialog', { name: 'Edit plan' })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Title').fill(nextTitle)

  if (status !== undefined) {
    await dialog.getByLabel('Status').selectOption(status)
  }

  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('status')).toContainText('Plan updated.')
  await expect(planCard(page, nextTitle)).toBeVisible()
}

export async function deletePlanViaUi(page: Page, title: string): Promise<void> {
  await page.getByRole('button', { name: `Delete ${title}` }).click()

  const dialog = page.getByRole('dialog', { name: 'Delete plan' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Delete plan' }).click()

  await expect(page.getByRole('status')).toContainText(`Deleted “${title}”.`)
  await expect(planCard(page, title)).toHaveCount(0)
}

export async function expandPlan(page: Page, title: string): Promise<Locator> {
  const card = planCard(page, title)
  await card.getByRole('button', { name: /Show activities/ }).click()
  await expect(card.getByRole('button', { name: 'Hide activities' })).toBeVisible()
  return card
}

export async function addPlanItemViaUi(
  page: Page,
  planTitle: string,
  itemTitle: string,
): Promise<void> {
  const card = planCard(page, planTitle)
  await card.getByRole('button', { name: 'Add task or activity' }).click()
  await card.getByLabel('Activity').fill(itemTitle)
  await card.getByRole('button', { name: 'Add activity' }).click()

  await expect(page.getByRole('status')).toContainText('Activity added.')
  await expect(card.getByText(itemTitle, { exact: true })).toBeVisible()
}

export async function setPlanItemStatus(
  page: Page,
  itemTitle: string,
  status: PlanStatusInput,
): Promise<void> {
  await page.getByLabel(`Status for ${itemTitle}`).selectOption(status)
}

export async function deletePlanItemViaUi(page: Page, itemTitle: string): Promise<void> {
  await page.getByRole('button', { name: `Delete activity ${itemTitle}` }).click()
  await expect(page.getByRole('status')).toContainText('Activity removed.')
}
