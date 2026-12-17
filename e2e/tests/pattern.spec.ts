import { expect, test } from '@playwright/test'

test('completes six patterns from Taman Pola', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const minimap = page.getByRole('navigation', { name: 'Peta lokasi' })
  await minimap.getByRole('button', { name: 'Taman Pola', exact: true }).click()
  await page.getByRole('link', { name: 'Masuk Taman Pola' }).click()
  await expect(page).toHaveURL(/\/main\/pattern-play$/)

  const game = page.frameLocator('iframe')
  await expect(game.getByRole('heading', { name: 'Lanjutkan Pola' })).toBeVisible()
  await game.getByRole('button', { name: 'Mulai', exact: true }).click()
  const choose = (name: string) => {
    const choice = game.getByRole('button', { name, exact: true })
    return isMobile ? choice.tap() : choice.press('Enter')
  }
  await choose('Lingkaran kuning')
  await expect(game.getByRole('heading', { name: 'Coba lagi' })).toBeVisible()
  const progress = game.getByRole('progressbar', { name: 'Ronde selesai' })
  await expect(progress).toHaveAttribute('aria-valuenow', '0')
  for (const [index, answer] of [
    'Lingkaran merah', 'Segitiga kuning', 'Kotak hijau', 'Segitiga kuning', 'Lingkaran merah', 'Kotak hijau',
  ].entries()) {
    if (index) await expect(game.getByRole('heading', { name: 'Isi tempat yang kosong' })).toBeVisible()
    await choose(answer)
    await expect(progress).toHaveAttribute('aria-valuenow', String(index + 1))
  }
  await game.getByRole('button', { name: 'Selesai', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Hebat, kamu berhasil!' })).toBeVisible()
})
