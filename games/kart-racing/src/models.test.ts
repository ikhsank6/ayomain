import { Box3 } from 'three'
import { expect, test } from 'vitest'
import { KART_PALETTES, makeBanana, makeBoostPad, makeItemCrate, makeKart, makeStar, makeTrackWorld } from './models'
import { createCircuit } from './track'

test('kart models, track world, and powerups build cleanly', () => {
  for (const palette of KART_PALETTES) {
    const kart = makeKart(palette)
    expect(kart.wheels).toHaveLength(4)
    expect(kart.frontSteers).toHaveLength(2)
    expect(new Box3().setFromObject(kart.root).min.y).toBeCloseTo(0, 1)
  }

  const circuit = createCircuit()
  const world = makeTrackWorld(circuit)
  expect(world.children.length).toBeGreaterThan(5)
  expect(new Box3().setFromObject(makeBoostPad()).max.x).toBeGreaterThan(1)
  expect(new Box3().setFromObject(makeItemCrate()).max.y).toBeGreaterThan(0.5)
  expect(new Box3().setFromObject(makeStar()).max.y).toBeGreaterThan(0.3)
  expect(new Box3().setFromObject(makeBanana()).min.y).toBeCloseTo(0, 2)
})
