import { test, expect } from '@playwright/test'

test('dashboard loads with title Accountable', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Accountable')
  await expect(page.getByRole('navigation')).toBeVisible()
  await expect(page.getByRole('link', { name: /dashboard/i })).toBeVisible()
})
