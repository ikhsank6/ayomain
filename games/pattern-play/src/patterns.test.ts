import { expect, test } from 'vitest'
import manifest from '../public/manifest.json'
import { patternAt } from './patterns'

test('all rounds show a repeating block with one valid choice for the gap', () => {
  for (let level = 1; level <= manifest.levels; level++) {
    const { sequence, gap, blockLength, choices, answer } = patternAt(level)
    expect(sequence.length).toBeGreaterThan(blockLength * 2)
    expect(gap).toBeGreaterThanOrEqual(blockLength)
    expect(answer).toBe(sequence[gap % blockLength])
    expect(new Set(choices).size).toBe(3)
    expect(choices).toContain(answer)
  }
})
