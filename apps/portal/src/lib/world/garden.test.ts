import { expect, test } from 'vitest'
import { growGarden, newGarden, plantStage, plotPositions, useGardenAction } from './garden'

test('each of the three beds has four independent plots', () => {
  expect(plotPositions).toHaveLength(12)
  expect(new Set(plotPositions.map(({ x, z }) => [x, z].join(','))).size).toBe(12)
  const garden = newGarden()
  expect(useGardenAction(garden, { type: 'plant', plot: 12, crop: 'tomato' }, 0)).toBe(false)
  expect(useGardenAction(garden, { type: 'plant', plot: 11, crop: 'tomato' }, 0)).toBe(true)
  expect(garden.plots.filter(Boolean)).toHaveLength(1)
})

test('a crop needs watering, then harvest fills the basket and a delivery empties it', () => {
  const garden = newGarden()
  useGardenAction(garden, { type: 'plant', plot: 0, crop: 'carrot' }, 0)
  expect(growGarden(garden, 0, 40_000)).toBe(false)
  expect(plantStage(garden.plots[0])).toBe('seed')
  expect(useGardenAction(garden, { type: 'harvest', plot: 0 }, 40_000)).toBe(false)
  expect(useGardenAction(garden, { type: 'water', plot: 0 }, 40_000)).toBe(true)
  expect(useGardenAction(garden, { type: 'water', plot: 0 }, 41_000)).toBe(false)
  growGarden(garden, 40_000, 76_000)
  expect(plantStage(garden.plots[0])).toBe('ripe')
  expect(useGardenAction(garden, { type: 'harvest', plot: 0 }, 76_000)).toBe(true)
  expect(useGardenAction(garden, { type: 'harvest', plot: 0 }, 76_000)).toBe(false)
  expect(garden.basket.carrot).toBe(1)
  expect(useGardenAction(garden, { type: 'deliver' }, 76_000)).toBe(true)
  expect(garden.delivered.carrot).toBe(1)
  expect(garden.basket.carrot).toBe(0)
  expect(plantStage(garden.plots[0])).toBe('empty')
})

test('growth counts active intervals once and starts after watering', () => {
  const garden = newGarden()
  useGardenAction(garden, { type: 'plant', plot: 0, crop: 'tomato' }, 0)
  useGardenAction(garden, { type: 'water', plot: 0 }, 500)
  growGarden(garden, 0, 1_000)
  growGarden(garden, 750, 1_500)
  expect(garden.plots[0]?.remainingMs).toBe(41_000)
  growGarden(garden, 100_000, 101_000)
  expect(garden.plots[0]?.remainingMs).toBe(40_000)
})
