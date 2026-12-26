import { test, expect } from '@playwright/test'

test('dark mode toggle persists after reload', async ({ page }) => {
  await page.goto('/')

  // Default is light mode
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark')

  // Click the toggle
  await page.getByRole('button', { name: /switch to dark mode/i }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  // Reload — choice should persist
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  // Toggle back to light
  await page.getByRole('button', { name: /switch to light mode/i }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  // Reload — light persists
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})
