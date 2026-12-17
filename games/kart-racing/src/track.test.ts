import { expect, test } from 'vitest'
import { computeLapDelta, createCircuit, projectOnTrack, sampleAt, TRACK_HALF_WIDTH } from './track'

test('circuit forms a smooth closed loop with boost pads, item rows, and stars', () => {
  const circuit = createCircuit()
  expect(circuit.totalLength).toBeGreaterThan(200)
  expect(circuit.boostPads).toHaveLength(6)
  expect(circuit.itemRows).toHaveLength(5)
  expect(circuit.stars).toHaveLength(18)

  const start = sampleAt(circuit, 0)
  const end = sampleAt(circuit, circuit.totalLength)
  expect(start.pos.distanceTo(end.pos)).toBeLessThan(0.01)

  const shifted = start.pos.clone().addScaledVector(start.right, 2.5)
  const projected = projectOnTrack(circuit, shifted.x, shifted.z)
  expect(projected.lateral).toBeCloseTo(2.5, 1)
  expect(Math.abs(projected.lateral)).toBeLessThan(TRACK_HALF_WIDTH)
})

test('lap delta detects forward and backward finish line crossings cleanly', () => {
  const len = 300
  expect(computeLapDelta(292, 5, len)).toBe(1)
  expect(computeLapDelta(5, 292, len)).toBe(-1)
  expect(computeLapDelta(120, 130, len)).toBe(0)
})
