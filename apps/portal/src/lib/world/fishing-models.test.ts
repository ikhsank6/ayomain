import { expect, test } from 'vitest'
import { createFishingModels } from './fishing-models'
import { fishingFloat, fishingSpot } from './places'
import { createFishDraw, fishTypes } from './fishing'

test('each draw cycle offers every species and avoids repeating the last fish at the boundary', () => {
  let swaps = 0
  const draw = createFishDraw(() => swaps++ === fishTypes.length - 1 ? 0 : 0.999)
  const first = fishTypes.map(() => draw())
  const second = fishTypes.map(() => draw())
  expect(new Set(first)).toEqual(new Set(fishTypes))
  expect(new Set(second)).toEqual(new Set(fishTypes))
  expect(second[0]).not.toBe(first.at(-1))
})

test('fish swim before a cast and stop moving when reduced motion is enabled', () => {
  const models = createFishingModels()
  const fish = models.root.getObjectByName('lake-fish')!.children[0]
  const start = fish.position.clone()
  models.update(0.4, false)
  expect(fish.position.distanceTo(start)).toBeGreaterThan(0.1)
  const next = fish.position.clone()
  models.update(0.4, true)
  expect(fish.position.equals(next)).toBe(true)
})

test('the fish that bites is the same species shown and recorded when reeling', () => {
  const draws = ['catfish', 'koi', 'gourami'] as const
  let index = 0
  const models = createFishingModels(() => draws[index++]!)
  const fish = models.root.getObjectByName('hooked-fish')!
  const splash = models.root.getObjectByName('fishing-splash')!
  const celebration = models.root.getObjectByName('fishing-celebration')!
  models.show('waiting', fishingSpot.x, fishingSpot.z, Math.PI)
  models.update(0.2, false)
  expect(fish.visible).toBe(false)
  expect(models.reel()).toBeUndefined()

  models.show('bite')
  models.update(0.26, false)
  expect(fish.visible && splash.visible).toBe(true)
  expect(celebration.visible).toBe(false)
  const biteHeight = fish.position.y
  expect(models.reel()).toBe('catfish')
  expect(fish.children.find(model => model.visible)?.name).toBe('catfish')
  models.update(0.46, false)
  expect(fish.position.y).toBeGreaterThan(biteHeight)
  expect(fish.position.z).toBeGreaterThan(fishingFloat.z + 1)
  expect(celebration.visible).toBe(false)
  models.update(0.24, false)
  expect(celebration.visible).toBe(true)
  expect(celebration.position.equals(fish.position)).toBe(true)
  models.update(1, false)
  expect(fish.visible || splash.visible || celebration.visible).toBe(false)
  models.show('waiting', fishingSpot.x, fishingSpot.z, Math.PI)
  models.show('bite')
  expect(models.reel()).toBe('koi')
})

test('reduced motion shows a still catch and a new cast clears it', () => {
  const models = createFishingModels()
  const fish = models.root.getObjectByName('hooked-fish')!
  const celebration = models.root.getObjectByName('fishing-celebration')!
  models.show('waiting', fishingSpot.x, fishingSpot.z, Math.PI)
  models.show('bite')
  models.reel()
  models.update(0, true)
  const pose = fish.position.clone()
  expect(fish.visible).toBe(true)
  expect(celebration.visible).toBe(true)
  expect(models.update(0.6, true)).toBe(false)
  expect(fish.position.equals(pose)).toBe(true)
  models.show('waiting', fishingSpot.x, fishingSpot.z, Math.PI)
  expect(fish.visible || celebration.visible).toBe(false)
})
