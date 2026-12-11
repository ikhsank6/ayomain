import { expect, test } from '@playwright/test'

test('opens a meadow plot with tools and delivers its saved harvest', async ({ page }) => {
  test.setTimeout(85_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Ke kebun' }).tap()
  const canvas = page.locator('.world-map canvas')
  const tools = page.getByRole('group', { name: 'Peralatan kebun' })
  await tools.getByRole('button', { name: 'Pilih cangkul' }).tap()
  // The first meadow tile as seen from the garden entrance on Pixel 7.
  const fieldFromEntrance = { x: 264, y: 530 }
  const fieldFromNearby = { x: 225, y: 517 }
  await canvas.tap({ position: fieldFromEntrance })
  await expect(page.getByText('Tanah siap ditanami. Pilih bibit!')).toBeVisible()

  await tools.getByRole('button', { name: 'Pilih bibit' }).tap()
  const seeds = page.getByRole('dialog', { name: 'Pilih benih' })
  await seeds.getByRole('button', { name: 'Wortel', exact: true }).tap()
  await expect(page.getByRole('button', { name: 'Tanam', exact: true })).toBeVisible()
  await canvas.tap({ position: fieldFromNearby })
  await expect(page.getByText('Bibit ditanam. Pilih penyiram!')).toBeVisible()
  await tools.getByRole('button', { name: 'Pilih penyiram' }).tap()
  await canvas.tap({ position: fieldFromNearby })
  await expect(page.getByText('Wortel sedang tumbuh')).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: 'Ke kebun' }).tap()
  await expect(tools).toBeVisible()
  await canvas.tap({ position: fieldFromEntrance })
  await expect(page.getByText('Wortel sedang tumbuh')).toBeVisible()
  await tools.getByRole('button', { name: 'Pilih keranjang panen' }).tap()
  const harvest = page.getByRole('button', { name: 'Panen', exact: true })
  await expect(harvest).toBeVisible({ timeout: 50_000 })
  await canvas.tap({ position: fieldFromNearby })
  const basket = page.getByLabel('Keranjang panen', { exact: true })
  await expect(basket).toContainText('🥕 1')

  await page.getByRole('button', { name: 'Bawa ke Lapak Buah' }).tap()
  const delivery = page.getByRole('button', { name: 'Taruh hasil panen' })
  await delivery.tap()
  await expect(page.getByText('Hasil panen dipajang di Lapak Buah!')).toBeVisible()
  await expect(basket).toHaveCount(0)
})
