import { Box3 } from 'three'
import { expect, test } from 'vitest'
import { cargoDisplay, letterBlock, locomotive, mysteryCrate, railwayTrack, wagon } from './models'

test('train, crates, and letter blocks sit cleanly on their base without clipping below zero', () => {
  const track = railwayTrack(10)
  const trackBox = new Box3().setFromObject(track)
  expect(trackBox.min.y).toBeCloseTo(0, 2)

  const loco = locomotive()
  const locoBox = new Box3().setFromObject(loco.group)
  expect(locoBox.min.y).toBeGreaterThanOrEqual(0.08)
  expect(loco.wheels).toHaveLength(6)

  const car = wagon(0)
  const carBox = new Box3().setFromObject(car.group)
  expect(carBox.min.y).toBeGreaterThanOrEqual(0.08)
  expect(car.wheels).toHaveLength(4)

  const crate = mysteryCrate('B', 1)
  expect(new Box3().setFromObject(crate.group).min.y).toBeGreaterThanOrEqual(-0.01)

  const block = letterBlock('B', 1)
  const blockBox = new Box3().setFromObject(block)
  expect(blockBox.min.y).toBeCloseTo(0, 2)
  expect(blockBox.max.y).toBeLessThan(1.3)

  const cargo = cargoDisplay('B', 'Bola', '⚽')
  expect(new Box3().setFromObject(cargo).min.y).toBeCloseTo(0, 2)
})
