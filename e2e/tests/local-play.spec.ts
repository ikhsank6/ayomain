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
  await game.getByRole('button', { name: 'Mulai', exact: true }).click()
  const heading = game.getByRole('heading', { name: /^Pilih huruf / })
  const progress = game.getByRole('progressbar', { name: 'Ronde selesai' })
  const letters = game.locator('.actions button')
  const encountered = new Set<string>()
  await context.setOffline(true)
  try {
    for (let level = 1; level <= 6; level++) {
      await expect(heading).toBeVisible()
      const letter = (await heading.textContent())!.slice(-1)
      expect(encountered.has(letter)).toBe(false)
      encountered.add(letter)
      const correct = game.getByRole('button', { name: letter, exact: true })
      if (level === 1) {
        const wrong = await letters.evaluateAll((buttons, target) =>
          buttons.find(button => button.getAttribute('aria-label') !== target)?.getAttribute('aria-label'),
        letter)
        await game.getByRole('button', { name: wrong!, exact: true }).press('Enter')
        await expect(game.locator('.board p')).toHaveText(/huruf yang sama/i)
        await expect(correct).toHaveClass(/hint/)
      }
      await correct.press('Enter')
      await expect(progress).toHaveAttribute('aria-valuenow', String(level))
      await expect(game.locator('.board h2')).toHaveText(new RegExp('^' + letter + ' untuk '))
      if (level < 6) await expect(heading).not.toHaveText('Pilih huruf ' + letter)
    }
    await expect(game.getByRole('heading', { name: 'Kereta siap berangkat!' })).toBeVisible()
    await game.getByRole('button', { name: 'Selesai', exact: true }).click()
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

test('hijaiyah garden rotates challenge modes and lights all six star lanterns', async ({ page }) => {
  await page.goto('/main/hijaiyah-learning')
  const game = page.frameLocator('iframe')
  await game.getByRole('button', { name: 'Mulai', exact: true }).click()
  const progress = game.getByRole('progressbar', { name: 'Ronde selesai' })
  const heading = game.locator('.board h2')
  const buttons = game.locator('.actions button')
  const modes = [/^Pilih huruf /, /^Tebak bayangan huruf /, /^Mana huruf untuk /]

  for (let level = 1; level <= 6; level++) {
    await expect(heading).toHaveText(modes[(level - 1) % modes.length])
    await expect(buttons).toHaveCount(level <= 2 ? 2 : level <= 4 ? 3 : 4)
    const labels = await buttons.evaluateAll(list => list.map(button => button.getAttribute('aria-label')!))
    for (const label of labels) {
      await game.getByRole('button', { name: label, exact: true }).press('Enter')
      if (await progress.getAttribute('aria-valuenow') === String(level)) break
    }
    await expect(progress).toHaveAttribute('aria-valuenow', String(level))
  }

  await expect(game.getByRole('heading', { name: 'Semua lentera bintang menyala!' })).toBeVisible()
  const lanterns = game.locator('.actions button')
  await expect(lanterns).toHaveCount(6)
  await lanterns.first().press('Enter')
  await game.getByRole('button', { name: 'Selesai', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Hebat, kamu berhasil!' })).toBeVisible()
})

test('shape builder assembles all six 3D wooden toys step by step', async ({ page }) => {
  await page.goto('/main/shape-builder')
  const game = page.frameLocator('iframe')
  await game.getByRole('button', { name: 'Mulai', exact: true }).click()
  const progress = game.getByRole('progressbar', { name: 'Ronde selesai' })
  const heading = game.locator('.board h2')
  const detail = game.locator('.board p')

  for (let level = 1; level <= 6; level++) {
    await expect(heading).toHaveText(/^Rakit /)
    if (level === 1) await game.getByRole('button', { name: 'Putar Roket 3D', exact: true }).press('Enter')
    const steps = level <= 2 ? 2 : 3
    for (let step = 1; step <= steps; step++) {
      await expect(detail).toHaveText(new RegExp(`\\(${step}/${steps}\\)$`))
      const text = (await detail.textContent())!
      const targetLabel = text.replace(/^Pasang /, '').replace(/\s*\(\d+\/\d+\)$/, '')
      await game.getByRole('button', { name: targetLabel, exact: true }).press('Enter')
    }
    await expect(progress).toHaveAttribute('aria-valuenow', String(level))
  }

  await expect(game.getByRole('heading', { name: 'Semua mainan selesai dirakit!' })).toBeVisible()
  const toys = game.locator('.actions button')
  await expect(toys).toHaveCount(6)
  await toys.first().press('Enter')
  await game.getByRole('button', { name: 'Selesai', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Hebat, kamu berhasil!' })).toBeVisible()
})

test('kart racing runs 3d countdown, racer picker, steering, drift, and minimap HUD', async ({ page }) => {
  await page.goto('/main/kart-racing')
  const game = page.frameLocator('iframe')
  await game.getByRole('radio', { name: /Rubah/i }).click()
  await game.getByRole('button', { name: 'Mulai Balapan', exact: true }).click()
  await expect(game.locator('#hud')).toBeVisible()
  await expect(game.locator('#racer-badge')).toHaveText('🦊')
  await expect(game.locator('#dash-gauge')).toBeVisible()
  await expect(game.locator('#lap')).toHaveText('1/3')
  await expect(game.locator('#minimap-dots circle')).toHaveCount(4)
  await expect(game.locator('#banner')).toHaveText('MELAJU!', { timeout: 6000 })

  const beforeDot = await game.locator('#minimap-dots circle').first().evaluate(el => ({
    cx: Number(el.getAttribute('cx')),
    cy: Number(el.getAttribute('cy')),
  }))
  await game.locator('#btn-left').dispatchEvent('pointerdown', { button: 0 })
  await page.waitForTimeout(350)
  await game.locator('#btn-left').dispatchEvent('pointerup')
  await game.locator('#btn-drift').dispatchEvent('pointerdown', { button: 0 })
  await page.waitForTimeout(250)
  await game.locator('#btn-drift').dispatchEvent('pointerup')

  await expect.poll(async () => {
    const afterDot = await game.locator('#minimap-dots circle').first().evaluate(el => ({
      cx: Number(el.getAttribute('cx')),
      cy: Number(el.getAttribute('cy')),
    }))
    return Math.hypot(afterDot.cx - beforeDot.cx, afterDot.cy - beforeDot.cy)
  }).toBeGreaterThan(1)

  await page.getByRole('button', { name: 'Jeda', exact: true }).click()
  await expect(game.getByRole('heading', { name: 'Istirahat sebentar' })).toBeVisible()
})
