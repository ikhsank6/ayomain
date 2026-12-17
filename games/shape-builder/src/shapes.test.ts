import { expect, test } from 'vitest'
import { buildStepOptions, optionCount, TOY_BLUEPRINTS } from './shapes'

test('all six 3D toys have multi-part blueprints and unique assembly options', () => {
  expect(TOY_BLUEPRINTS).toHaveLength(6)
  expect(new Set(TOY_BLUEPRINTS.map(toy => toy.id)).size).toBe(6)

  for (let level = 1; level <= 6; level++) {
    const toy = TOY_BLUEPRINTS[level - 1]
    expect(toy.parts.length).toBeGreaterThanOrEqual(2)
    for (const part of toy.parts) {
      const options = buildStepOptions(part, level, () => 0.42)
      expect(options).toHaveLength(optionCount(level))
      expect(options.some(opt => opt.shape === part.shape && opt.color === part.color)).toBe(true)
      expect(new Set(options.map(opt => `${opt.shape}:${opt.color}`)).size).toBe(options.length)
    }
  }
})
