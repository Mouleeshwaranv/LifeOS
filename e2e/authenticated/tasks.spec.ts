import { EMPTY_STORAGE_STATE, expect, signOutThroughUi, test } from '../fixtures/auth'
import {
  createTaskViaUi,
  deleteTaskViaUi,
  editTaskViaUi,
  expectTaskStatus,
  openTasks,
  TASK_XP,
  taskCard,
} from '../fixtures/tasks'
import { collectPageErrors, expectStat, signUpNewUser, uniqueTitle } from '../fixtures/ui'

test.describe('worker storage state (read-only)', () => {
  test('tasks page loads with empty statistics', async ({ page }) => {
    const errors = collectPageErrors(page)

    await openTasks(page)

    await expectStat(page, 'Total tasks', 0, '0 overdue')
    await expectStat(page, 'Pending', 0, 'Ready to start')
    await expectStat(page, 'In progress', 0, 'Currently active')
    await expectStat(page, 'Completed', 0, 'Finished tasks')
    await expectStat(page, 'Total XP', 0, 'Level 1')

    await expect(page.getByRole('heading', { name: 'Create your first task' })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('shows loading, error, and retry states', async ({ page }) => {
    let releaseLoading: () => void = () => {}
    const loadingGate = new Promise<void>((resolve) => {
      releaseLoading = resolve
    })
    let failRequests = true

    await page.route('**/rest/v1/tasks*', async (route) => {
      if (route.request().method() !== 'GET') {
        await route.continue()
        return
      }

      await loadingGate

      if (failRequests) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Forced tasks failure' }),
        })
        return
      }

      await route.continue()
    })

    await page.goto('/tasks')
    await expect(page.getByLabel('Loading tasks')).toBeVisible()
    releaseLoading()

    await expect(page.getByRole('alert')).toContainText('Could not load your tasks')

    failRequests = false
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('heading', { name: 'Create your first task' })).toBeVisible()
  })
})

test.describe('dedicated user journeys', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE })

  test('creates, edits, and deletes a task', async ({ page }) => {
    await signUpNewUser(page, 'tasks')
    await openTasks(page)

    const title = uniqueTitle('Task CRUD')
    await createTaskViaUi(page, {
      title,
      description: 'Created by the authenticated tasks journey.',
    })

    const card = taskCard(page, title)
    await expect(card.getByText('Pending', { exact: true })).toBeVisible()
    await expect(card.getByText(`${TASK_XP.medium} XP reward`, { exact: true })).toBeVisible()
    await expectStat(page, 'Total tasks', 1)
    await expectStat(page, 'Pending', 1)

    const editedTitle = uniqueTitle('Task edited')
    await editTaskViaUi(page, title, editedTitle)
    await expect(page.getByText(title, { exact: true })).toHaveCount(0)

    await deleteTaskViaUi(page, editedTitle)
    await expectStat(page, 'Total tasks', 0)
    await expect(page.getByRole('heading', { name: 'Create your first task' })).toBeVisible()
  })

  test('awards XP once across complete, reopen, and re-complete', async ({ page }) => {
    await signUpNewUser(page, 'tasks')
    await openTasks(page)

    const title = uniqueTitle('Task lifecycle')
    await createTaskViaUi(page, { title })

    await page.getByRole('button', { name: `Start ${title}` }).click()
    await expect(page.getByRole('status')).toContainText(`Started “${title}”.`)
    await expectTaskStatus(page, title, 'In progress')
    await expectStat(page, 'In progress', 1)
    await expectStat(page, 'Pending', 0)

    await page.getByRole('button', { name: `Complete ${title}` }).click()
    await expect(page.getByRole('status')).toContainText(
      `Completed “${title}” +${TASK_XP.medium} XP.`,
    )
    await expectTaskStatus(page, title, 'Completed')
    await expect(
      taskCard(page, title).getByText(`${TASK_XP.medium} XP earned`, { exact: true }),
    ).toBeVisible()
    await expectStat(page, 'Completed', 1, 'Finished tasks')
    await expectStat(page, 'Total XP', TASK_XP.medium, 'Level 1')

    await page.reload()
    await expectTaskStatus(page, title, 'Completed')
    await expectStat(page, 'Total XP', TASK_XP.medium)

    await page.getByRole('button', { name: `Reopen ${title}` }).click()
    await expect(page.getByRole('status')).toContainText(`Reopened “${title}”.`)
    await expectTaskStatus(page, title, 'Pending')
    await expectStat(page, 'Total XP', TASK_XP.medium)

    await page.getByRole('button', { name: `Complete ${title}` }).click()
    await expect(page.getByRole('status')).toContainText(`Completed “${title}”.`)
    await expectStat(page, 'Total XP', TASK_XP.medium)
    await expectStat(page, 'Completed', 1, 'Finished tasks')

    await deleteTaskViaUi(page, title)
    await expectStat(page, 'Total tasks', 0)
    await expectStat(page, 'Total XP', TASK_XP.medium)
    await expect(page.getByRole('heading', { name: 'Create your first task' })).toBeVisible()
  })

  test('keeps task data isolated between users', async ({ page }) => {
    await signUpNewUser(page, 'isolation')
    await openTasks(page)

    const firstTitle = uniqueTitle('Isolation task A')
    await createTaskViaUi(page, { title: firstTitle })
    await expect(taskCard(page, firstTitle)).toBeVisible()

    await signOutThroughUi(page)

    await signUpNewUser(page, 'isolation')
    await openTasks(page)

    await expect(page.getByRole('heading', { name: 'Create your first task' })).toBeVisible()
    await expect(page.getByText(firstTitle, { exact: true })).toHaveCount(0)

    const secondTitle = uniqueTitle('Isolation task B')
    await createTaskViaUi(page, { title: secondTitle })
    await expect(taskCard(page, secondTitle)).toBeVisible()
    await expect(page.getByText(firstTitle, { exact: true })).toHaveCount(0)
  })
})
