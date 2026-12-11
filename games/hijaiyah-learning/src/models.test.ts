import { Box3 } from 'three'
import { expect, test } from 'vitest'
import { HIJAIYAH_LETTERS } from './hijaiyah'
import { cluePlaque, hijaiyahTile, lanternPedestal, rewardMedallion, starPillar } from './models'

test('3d garden props and hijaiyah tiles sit cleanly on y = 0', () => {
  const pedestal = lanternPedestal()
  expect(new Box3().setFromObject(pedestal.group).min.y).toBeCloseTo(0, 2)

  const pillar = starPillar()
  expect(new Box3().setFromObject(pillar.group).min.y).toBeCloseTo(0, 2)
  pillar.setLit(true)

  const sample = HIJAIYAH_LETTERS[1]
  const tile = hijaiyahTile(sample, 0)
  const tileBox = new Box3().setFromObject(tile)
  expect(tileBox.min.y).toBeCloseTo(0, 2)
  expect(tileBox.max.y).toBeLessThan(1.5)

  const plaque = cluePlaque(sample, 'shadow', 1)
  expect(new Box3().setFromObject(plaque).max.x).toBeGreaterThan(0.5)

  const reward = rewardMedallion(sample)
  expect(new Box3().setFromObject(reward).max.y).toBeGreaterThan(0.7)
})
