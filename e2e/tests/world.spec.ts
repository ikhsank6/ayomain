import { expect, test } from '@playwright/test'

test('the game world fills the viewport and opens a location with the keyboard', async ({ page }) => {
  await page.goto('/')
  const map = page.locator('.world-map canvas')
  await expect(map).toBeVisible()
  expect(await map.boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() })
  await expect(page.locator('.site-header, .site-footer')).toHaveCount(0)
  await map.focus()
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

test('opens profile navigation from the in-game menu', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Buka menu game' }).click()
  const menu = page.getByRole('dialog', { name: 'Menu Game' })
  await expect(menu).toBeVisible()
  await menu.getByRole('link', { name: 'Profil Pemain' }).click()
  await expect(page).toHaveURL(/\/profil$/)
  await expect(page.getByRole('heading', { name: 'Siapa yang bermain?' })).toBeVisible()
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
