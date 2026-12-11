import { expect, test } from '@playwright/test'

test('drives beyond the old map bounds and plants a saved oil palm', async ({ page, context, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.getByRole('button', { name: 'Ke traktor', exact: true }).click()
  const mount = page.getByRole('button', { name: 'Naik traktor', exact: true })
  const dismount = page.getByRole('button', { name: 'Turun dari traktor', exact: true })
  await expect(mount).toBeVisible()
  if (isMobile) await mount.tap()
  else await mount.press('e')
  await expect(dismount).toBeVisible()

  const minimap = page.getByRole('navigation', { name: 'Peta lokasi' })
  const position = () => minimap.locator('.minimap-player').evaluate(marker => parseFloat(marker.style.left))
  const start = await position()
  if (isMobile) {
    const joystick = page.getByRole('group', { name: 'Joystick arah' })
    const bounds = (await joystick.boundingBox())!
    const center = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }
    const input = await context.newCDPSession(page)
    try {
      await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [center] })
      await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...center, x: center.x + 70 }] })
      await expect.poll(position).toBeGreaterThan(start + 1)
    } finally {
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await input.detach()
    }
  } else {
    await page.keyboard.down('ArrowRight')
    try { await expect.poll(position).toBeGreaterThan(start + 1) }
    finally { await page.keyboard.up('ArrowRight') }
  }

  const surface = minimap.locator('.minimap-surface')
  const bounds = (await surface.boundingBox())!
  // The far side of the new loop, east of the old world boundary.
  await surface.click({ position: { x: bounds.width * 0.9, y: bounds.height * 0.9 } })
  await expect.poll(position).toBeGreaterThan(88)
  const orchard = minimap.getByRole('button', { name: 'Kebun Sawit', exact: true })
  await orchard.click()
  await expect.poll(position).toBeLessThan(68)
  await dismount.click()
  await expect(mount).toBeVisible()
  await orchard.click()

  const tools = page.getByRole('group', { name: 'Peralatan kebun' })
  await tools.getByRole('button', { name: 'Pilih cangkul' }).click()
  await page.getByRole('button', { name: 'Cangkul tanah', exact: true }).click()
  await tools.getByRole('button', { name: 'Pilih bibit' }).click()
  await page.getByRole('dialog', { name: 'Pilih benih' }).getByRole('button', { name: 'Sawit', exact: true }).click()
  await page.getByRole('button', { name: 'Tanam', exact: true }).click()
  await tools.getByRole('button', { name: 'Pilih penyiram' }).click()
  await page.getByRole('button', { name: 'Siram', exact: true }).click()
  await expect(page.getByText('Sawit sedang tumbuh')).toBeVisible()

  await page.reload()
  await orchard.click()
  await expect(page.getByText('Sawit sedang tumbuh')).toBeVisible()
})
