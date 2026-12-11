import { expect, test } from '@playwright/test'

test('walks across the 3D island and enters a game with the keyboard', async ({ page }) => {
  await page.goto('/')
  const map = page.locator('.world-map canvas')
  await expect(map).toBeVisible()
  await expect(page.getByRole('link', { name: 'Mainkan Kenali Huruf' })).toBeVisible()
  await page.getByRole('button', { name: 'Jelajahi pulau' }).click()
  await expect(map).toBeFocused()
  await page.keyboard.down('ArrowUp')
  try {
    await expect(page.getByRole('link', { name: 'Masuk Peternakan' })).toBeVisible()
  } finally {
    await page.keyboard.up('ArrowUp')
  }
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/main\/animal-matching$/)
  await expect(page.frameLocator('iframe').getByRole('heading', { name: 'Cocokkan Hewan' })).toBeVisible()
})

test('the landing page can launch a game on a browser without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type: string, options?: unknown) {
      if (type.startsWith('webgl')) return null
      return Reflect.apply(getContext, this, [type, options])
    } as typeof getContext
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Mainkan Kenali Huruf' }).click()
  await expect(page).toHaveURL(/\/main\/alphabet-learning$/)
  await expect(page.frameLocator('iframe').getByRole('heading', { name: 'Kenali Huruf' })).toBeVisible()
})
