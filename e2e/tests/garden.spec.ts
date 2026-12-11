import { expect, test } from '@playwright/test'

test('plants, waters, and delivers a saved harvest from the world garden', async ({ page }) => {
  test.setTimeout(85_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Ke kebun' }).tap()
  await page.getByRole('button', { name: 'Tanam', exact: true }).tap()
  const seeds = page.getByRole('dialog', { name: 'Pilih benih' })
  await seeds.getByRole('button', { name: 'Wortel', exact: true }).tap()
  await page.getByRole('button', { name: 'Siram', exact: true }).tap()
  await expect(page.getByText('Wortel sedang tumbuh')).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: 'Ke kebun' }).tap()
  await expect(page.getByText('Wortel sedang tumbuh')).toBeVisible()
  const harvest = page.getByRole('button', { name: 'Panen', exact: true })
  await expect(harvest).toBeVisible({ timeout: 50_000 })
  await harvest.tap()
  await expect(page.getByLabel('Keranjang panen')).toContainText('🥕 1')

  await page.getByRole('button', { name: 'Bawa ke Lapak Buah' }).tap()
  const delivery = page.getByRole('button', { name: 'Taruh hasil panen' })
  await delivery.tap()
  await expect(page.getByText('Hasil panen dipajang di Lapak Buah!')).toBeVisible()
  await expect(page.getByLabel('Keranjang panen')).toHaveCount(0)
})
