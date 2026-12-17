import { Box3 } from 'three'
import { expect, test } from 'vitest'
import { shapeBlockChoice, toyAssembly, turntable } from './models'
import { TOY_BLUEPRINTS } from './shapes'

test('turntable, choice blocks, and all 6 toy assemblies sit cleanly above y = 0', () => {
  const table = turntable()
  expect(new Box3().setFromObject(table.group).min.y).toBeCloseTo(0, 2)

  for (const shape of ['kubus', 'bola', 'kerucut', 'tabung'] as const) {
    const choice = shapeBlockChoice(shape, 'merah')
    expect(new Box3().setFromObject(choice.group).min.y).toBeCloseTo(0, 2)
  }

  for (const blueprint of TOY_BLUEPRINTS) {
    const assembly = toyAssembly(blueprint)
    for (const slot of assembly.slots) slot.solid.visible = true
    assembly.details.visible = true
    const box = new Box3().setFromObject(assembly.root)
    expect(box.min.y).toBeGreaterThanOrEqual(-0.2)
    expect(box.max.y).toBeGreaterThan(1.4)
  }
})
