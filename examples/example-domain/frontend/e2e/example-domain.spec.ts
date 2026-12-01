import { expect, test } from '@playwright/test'

// Evidence for the verify skill: follows the items-page acceptance steps against the running app.
const shots = process.env.PMX_EVIDENCE ? `${process.env.PMX_EVIDENCE}/screenshots` : 'test-results'

test('create an item on the items screen', async ({ page }) => {
  await page.goto('/')
  await page.screenshot({ path: `${shots}/01-empty.png`, fullPage: true })
  await page.getByLabel('이름').fill('apple')
  await page.getByRole('button', { name: '만들기' }).click()
  await expect(page.getByText(/^#\d+ apple$/)).toBeVisible()
  await page.screenshot({ path: `${shots}/02-created.png`, fullPage: true })
})
