import { expect, test } from '@playwright/test'

test('games play bundled Indonesian narration and replay it offline', async ({ page, context }) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      if (!(this instanceof HTMLAudioElement) || !this.src.startsWith('data:audio/mpeg')) return play.call(this)
      const { dataset } = document.documentElement
      dataset.narrationAttempts = String(Number(dataset.narrationAttempts ?? 0) + 1)
      return play.call(this).then(() => {
        dataset.narrationPlays = String(Number(dataset.narrationPlays ?? 0) + 1)
      })
    }
  })

  for (const slug of ['alphabet-learning', 'animal-matching', 'counting-fruits', 'hijaiyah-learning', 'shape-builder']) {
    await page.goto(`main/${slug}`)
    const game = page.frameLocator('iframe')
    const root = game.locator('html')
    await game.getByRole('button', { name: /^Mulai( bermain)?$/i }).click()
    await expect(root).toHaveAttribute('data-narration-plays', '1')

    await context.setOffline(true)
    try {
      const replay = game.getByRole('button', { name: /^(Ulangi instruksi|Dengar pesanan)$/ })
      const priorPlays = Number(await root.getAttribute('data-narration-plays'))
      await replay.click()
      await expect.poll(async () => Number(await root.getAttribute('data-narration-plays'))).toBeGreaterThan(priorPlays)
      await page.getByRole('button', { name: 'Bisukan suara' }).click()
      const attempts = await root.getAttribute('data-narration-attempts')
      await replay.click()
      await expect(root).toHaveAttribute('data-narration-attempts', attempts!)
    } finally {
      await context.setOffline(false)
    }
  }
})
