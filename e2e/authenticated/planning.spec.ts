import { EMPTY_STORAGE_STATE, expect, signOutThroughUi, test } from '../fixtures/auth'
import {
  addPlanItemViaUi,
  createPlanViaUi,
  deletePlanItemViaUi,
  deletePlanViaUi,
  editPlanViaUi,
  expandPlan,
  openPlanning,
  planCard,
  setPlanItemStatus,
} from '../fixtures/planning'
import { collectPageErrors, expectStat, signUpNewUser, uniqueTitle } from '../fixtures/ui'

test.describe('worker storage state (read-only)', () => {
  test('planning page loads with empty statistics', async ({ page }) => {
    const errors = collectPageErrors(page)

    await openPlanning(page)

    await expectStat(page, 'Active plans', 0, 'Planned or in progress')
    await expectStat(page, 'Due this week', 0, 'By the end of this week')
    await expectStat(page, 'Completed activities', 0, '0 total · 0 overdue')
    await expectStat(page, 'Completion rate', '0%', '0 of 0 done')

    await expect(page.getByRole('heading', { name: 'Create your first plan' })).toBeVisible()
    expect(errors).toEqual([])
  })

  test('shows loading, error, and retry states', async ({ page }) => {
    let releaseLoading: () => void = () => {}
    const loadingGate = new Promise<void>((resolve) => {
      releaseLoading = resolve
    })
    let failRequests = true

    await page.route('**/rest/v1/plans*', async (route) => {
      if (route.request().method() !== 'GET') {
        await route.continue()
        return
      }

      await loadingGate

      if (failRequests) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Forced plans failure' }),
        })
        return
      }

      await route.continue()
    })

    await page.goto('/planning')
    await expect(page.getByLabel('Loading plans')).toBeVisible()
    releaseLoading()

    await expect(page.getByRole('alert')).toContainText('Could not load your plans')

    failRequests = false
    await page.getByRole('button', { name: 'Try again' }).click()
    await expect(page.getByRole('heading', { name: 'Create your first plan' })).toBeVisible()
  })
})

test.describe('dedicated user journeys', () => {
  test.use({ storageState: EMPTY_STORAGE_STATE })

  test('creates, edits, and deletes a plan', async ({ page }) => {
    await signUpNewUser(page, 'planning')
    await openPlanning(page)

    const title = uniqueTitle('Plan CRUD')
    await createPlanViaUi(page, {
      title,
      description: 'Created by the authenticated planning journey.',
    })

    const card = planCard(page, title)
    await expect(card.getByText('Weekly', { exact: true })).toBeVisible()
    await expect(card.getByText('Planned', { exact: true })).toBeVisible()
    await expectStat(page, 'Active plans', 1)

    const editedTitle = uniqueTitle('Plan edited')
    await editPlanViaUi(page, title, editedTitle, 'in_progress')
    await expect(
      planCard(page, editedTitle).getByText('In progress', { exact: true }),
    ).toBeVisible()
    await expect(page.getByText(title, { exact: true })).toHaveCount(0)

    await deletePlanViaUi(page, editedTitle)
    await expectStat(page, 'Active plans', 0)
    await expect(page.getByRole('heading', { name: 'Create your first plan' })).toBeVisible()
  })

  test('adds, persists, updates, and deletes a plan activity', async ({ page }) => {
    await signUpNewUser(page, 'planning')
    await openPlanning(page)

    const planTitle = uniqueTitle('Plan items')
    await createPlanViaUi(page, { title: planTitle })

    let card = await expandPlan(page, planTitle)
    await expect(card.getByText(/No activities yet/)).toBeVisible()

    const itemTitle = uniqueTitle('Plan item')
    await addPlanItemViaUi(page, planTitle, itemTitle)
    await expect(card.getByText('0/1 · 0%', { exact: true })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Planning', level: 1 })).toBeVisible()
    card = await expandPlan(page, planTitle)
    await expect(card.getByText(itemTitle, { exact: true })).toBeVisible()

    await setPlanItemStatus(page, itemTitle, 'completed')
    await expect(card.getByText('1/1 · 100%', { exact: true })).toBeVisible()
    await expectStat(page, 'Completed activities', 1)
    await expectStat(page, 'Completion rate', '100%', '1 of 1 done')

    await deletePlanItemViaUi(page, itemTitle)
    await expect(card.getByText(/No activities yet/)).toBeVisible()
  })

  test('keeps planning data isolated between users', async ({ page }) => {
    await signUpNewUser(page, 'isolation')
    await openPlanning(page)

    const firstTitle = uniqueTitle('Isolation plan A')
    await createPlanViaUi(page, { title: firstTitle })
    await expect(planCard(page, firstTitle)).toBeVisible()

    await signOutThroughUi(page)

    await signUpNewUser(page, 'isolation')
    await openPlanning(page)

    await expect(page.getByRole('heading', { name: 'Create your first plan' })).toBeVisible()
    await expect(page.getByText(firstTitle, { exact: true })).toHaveCount(0)

    const secondTitle = uniqueTitle('Isolation plan B')
    await createPlanViaUi(page, { title: secondTitle })
    await expect(planCard(page, secondTitle)).toBeVisible()
    await expect(page.getByText(firstTitle, { exact: true })).toHaveCount(0)
  })
})
