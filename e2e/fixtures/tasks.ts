import { expect, type Locator, type Page } from '@playwright/test'

/** Client-side mirror of the database reward table, used only for assertions. */
export const TASK_XP = {
  easy: 10,
  medium: 25,
  hard: 50,
  very_hard: 100,
} as const

export type TaskDifficulty = keyof typeof TASK_XP

export async function openTasks(page: Page): Promise<void> {
  await page.goto('/tasks')
  await expect(page.getByRole('heading', { name: 'Tasks', level: 1 })).toBeVisible()
}

export async function openNewTaskDialog(page: Page): Promise<Locator> {
  // The header action and the empty-state action share the same name.
  await page.getByRole('button', { name: 'New task' }).first().click()

  const dialog = page.getByRole('dialog', { name: 'New task' })
  await expect(dialog).toBeVisible()
  return dialog
}

export function taskCard(page: Page, title: string): Locator {
  return page
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) })
}

export async function createTaskViaUi(
  page: Page,
  input: { title: string; description?: string; difficulty?: TaskDifficulty },
): Promise<void> {
  const dialog = await openNewTaskDialog(page)
  await dialog.getByLabel('Task title').fill(input.title)

  if (input.description !== undefined) {
    await dialog.getByLabel('Description').fill(input.description)
  }

  if (input.difficulty !== undefined) {
    await dialog.getByLabel('Difficulty').selectOption(input.difficulty)
  }

  await dialog.getByRole('button', { name: 'Create task' }).click()
  await expect(page.getByRole('status')).toContainText('Task created.')
  await expect(taskCard(page, input.title)).toBeVisible()
}

export async function editTaskViaUi(
  page: Page,
  currentTitle: string,
  nextTitle: string,
): Promise<void> {
  await page.getByRole('button', { name: `Edit ${currentTitle}` }).click()

  const dialog = page.getByRole('dialog', { name: 'Edit task' })
  await expect(dialog).toBeVisible()
  await dialog.getByLabel('Task title').fill(nextTitle)
  await dialog.getByRole('button', { name: 'Save changes' }).click()

  await expect(page.getByRole('status')).toContainText('Task updated.')
  await expect(taskCard(page, nextTitle)).toBeVisible()
}

export async function deleteTaskViaUi(page: Page, title: string): Promise<void> {
  await page.getByRole('button', { name: `Delete ${title}` }).click()

  const dialog = page.getByRole('dialog', { name: 'Delete task' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Delete task' }).click()

  await expect(page.getByRole('status')).toContainText(`Deleted “${title}”.`)
  await expect(taskCard(page, title)).toHaveCount(0)
}

export async function expectTaskStatus(
  page: Page,
  title: string,
  status: 'Pending' | 'In progress' | 'Completed',
): Promise<void> {
  await expect(taskCard(page, title).getByText(status, { exact: true })).toBeVisible()
}
