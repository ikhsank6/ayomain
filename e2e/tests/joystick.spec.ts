import { expect, test } from '@playwright/test'

test('touch joystick steers diagonally and stops when the touch ends or is cancelled', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Buka peta dunia' }).tap()
  const joystick = page.getByRole('group', { name: 'Joystick arah' })
  const marker = page.locator('.world-avatar')
  await expect(marker).toBeVisible()
  const position = () => marker.evaluate(element => ({
    x: parseFloat(element.style.left),
    y: parseFloat(element.style.top),
  }))
  const bounds = (await joystick.boundingBox())!
  const center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
  const session = await context.newCDPSession(page)

  async function touch(type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', point?: typeof center) {
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] })
  }

  async function expectStopped() {
    await expect(joystick).not.toHaveClass(/world-joystick--active/)
    const stopped = await position()
    await page.waitForTimeout(300)
    expect(await position()).toEqual(stopped)
  }

  try {
    const start = await position()
    await touch('touchStart', center)
    await expect(joystick).toHaveClass(/world-joystick--active/)
    await touch('touchMove', { x: center.x + bounds.width, y: center.y - bounds.height })
    await expect.poll(async () => {
      const current = await position()
      return current.x > start.x + 0.5 && current.y < start.y - 0.2
    }).toBe(true)
    await touch('touchEnd')
    await expectStopped()

    const restart = await position()
    await touch('touchStart', center)
    await touch('touchMove', { x: center.x - bounds.width / 3, y: center.y })
    await expect.poll(async () => (await position()).x).toBeLessThan(restart.x - 0.5)
    await touch('touchCancel')
    await expectStopped()

    const floatStart = { x: bounds.x + 230, y: bounds.y - 160 }
    const beforeFloat = await position()
    await touch('touchStart', floatStart)
    await touch('touchMove', { x: floatStart.x + 56, y: floatStart.y - 36 })
    await expect(joystick).toHaveClass(/world-joystick--active/)
    await expect(joystick).toHaveClass(/world-joystick--floating/)
    const floatingBox = (await joystick.boundingBox())!
    expect(Math.abs(floatingBox.x + floatingBox.width / 2 - floatStart.x)).toBeLessThan(8)
    expect(Math.abs(floatingBox.y + floatingBox.height / 2 - floatStart.y)).toBeLessThan(8)
    await expect.poll(async () => {
      const current = await position()
      return current.x > beforeFloat.x + 0.5 && current.y < beforeFloat.y - 0.2
    }).toBe(true)
    await touch('touchEnd')
    await expectStopped()
  } finally {
    await session.detach()
  }
})
