import { expect, test } from '@playwright/test'

test('alphabet train gives hints and saves local progress while offline', async ({ page, context, browser }) => {
  await page.goto('/profil')
  await page.getByRole('button', { name: 'Tambah profil' }).click()
  await page.getByLabel('Nama panggilan').fill('Tika')
  await page.getByRole('button', { name: 'Simpan Profil' }).click()
  await page.getByRole('button', { name: /Tika 3 tahun/ }).click()
  await expect(page.getByRole('heading', { name: 'Halo, Tika!' })).toBeVisible()
  await page.getByRole('link', { name: 'Mainkan Kenali Huruf' }).click()
  const game = page.frameLocator('iframe')
  await game.getByRole('button', { name: 'Mulai bermain' }).click()
  const heading = game.getByRole('heading', { name: /^Isi gerbong / })
  const progress = game.getByRole('progressbar', { name: 'Gerbong terisi' })
  const letters = game.getByRole('button', { name: /^[A-Z]$/ })
  const encountered = new Set<string>()
  await context.setOffline(true)
  try {
    for (let level = 1; level <= 6; level++) {
      const letter = (await heading.textContent())!.slice(-1)
      expect(encountered.has(letter)).toBe(false)
      encountered.add(letter)
      const correct = game.getByRole('button', { name: letter, exact: true })
      if (level === 1) {
        await letters.filter({ hasNotText: letter }).first().click()
        await expect(game.locator('#feedback')).toHaveText(/huruf yang sama/i)
        await expect(correct).toHaveClass(/hint/)
        await correct.press('Enter')
      } else if (level === 2) {
        await correct.dragTo(game.locator('#target'))
      } else {
        await correct.click()
      }
      await expect(progress).toHaveAttribute('value', String(level))
      await expect(game.locator('#feedback')).toHaveText(new RegExp('^' + letter + ' untuk '))
      if (level < 6) await expect(heading).not.toHaveText('Isi gerbong ' + letter)
    }
    await expect(page.getByText('Hasil bermain sudah tersimpan.')).toBeVisible()
  } finally {
    await context.setOffline(false)
  }

  await page.getByRole('button', { name: 'Pilih game lain' }).click()
  await expect(page.locator('#terakhir')).toContainText('Kenali Huruf')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Halo, Tika!' })).toBeVisible()
  await expect(page.locator('#terakhir')).toContainText('1 kali · 6 ronde')

  const other = await browser.newPage({ baseURL: page.url() })
  try {
    await other.goto('/profil')
    await expect(other.getByRole('heading', { name: 'Siapa yang bermain?' })).toBeVisible()
    await expect(other.getByText('Tika')).toHaveCount(0)
  } finally { await other.close() }

  await page.getByRole('link', { name: 'Profil Pemain' }).click()
  await page.getByRole('button', { name: 'Hapus Tika' }).click()
  const dialog = page.getByRole('dialog', { name: 'Hapus Tika?' })
  await dialog.getByRole('button', { name: 'Hapus', exact: true }).click()
  await expect(page.getByText('Tika', { exact: true })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Siapa yang bermain?' })).toBeVisible()
  await expect(page.getByText('Tika')).toHaveCount(0)
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('ayomain.local.v1')!))
  expect(stored.sessions).toHaveLength(0)
})

test('animal game lets players greet the animals before finishing', async ({ page }) => {
  await page.goto('/main/animal-matching')
  const game = page.frameLocator('iframe')
  await game.getByRole('button', { name: 'Mulai', exact: true }).click()
  const progress = game.getByRole('progressbar', { name: 'Ronde selesai' })
  for (let level = 1; level <= 6; level++) {
    await expect(game.getByRole('heading', { name: 'Siapa yang sembunyi?' })).toBeVisible()
    const choices = await game.locator('.actions button').evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label')!))
    for (const name of choices) {
      await game.getByRole('button', { name, exact: true }).press('Enter')
      if (await progress.getAttribute('aria-valuenow') === String(level)) break
    }
    await expect(progress).toHaveAttribute('aria-valuenow', String(level))
  }
  await expect(game.getByRole('heading', { name: 'Semua sudah ketemu!' })).toBeVisible()
  const animals = game.locator('.actions button')
  await expect(animals).toHaveCount(6)
  await animals.first().press('Enter')
  await expect(game.getByRole('status')).not.toHaveText('Hore! Semua hewan sudah ketemu!')
  await game.getByRole('button', { name: 'Selesai', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Hebat, kamu berhasil!' })).toBeVisible()
})
