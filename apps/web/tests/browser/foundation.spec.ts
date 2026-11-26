import { test, expect } from '@playwright/test'

test('synthetic dashboard survives stopped emulators with no cloud fallback', async ({ page }) => {
  const unexpected: string[] = []
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (!['127.0.0.1', 'localhost'].includes(url.hostname) && !['data:', 'blob:'].includes(url.protocol)) unexpected.push(request.url())
  })
  // Simulate both emulators stopped; deny every non-Vite request as well.
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' && url.port === '5173') await route.continue()
    else await route.abort('connectionrefused')
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'HQ Dashboard' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('Local Firebase is unavailable')
  await expect(page.getByRole('row')).toHaveCount(17)
  const cards = page.locator('.summary-card')
  await expect(cards.nth(0).locator('dd').first()).toHaveText('16')
  await expect(cards.nth(1).locator('dd').first()).toHaveText('12')
  await expect(cards.nth(2).locator('dd').first()).toHaveText('35')
  await page.getByRole('button', { name: 'Check connection' }).click()
  await expect(page.getByRole('status')).toContainText('Local Firebase is unavailable')
  expect(unexpected).toEqual([])
})
