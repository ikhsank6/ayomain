import { expect, test } from 'vitest'
import { buildRound, EXAMPLE_WORDS } from './letters'

test('rounds add a third choice and never repeat a target during one trip', () => {
  const used = new Set<string>()
  for (let level = 1; level <= 6; level++) {
    const round = buildRound(level, () => 0, used)
    expect(used.has(round.letter)).toBe(false)
    if (level <= 3) expect('ABCDEFGHIJ').toContain(round.letter)
    expect(round.options).toContain(round.letter)
    expect(new Set(round.options).size).toBe(level <= 2 ? 2 : 3)
    expect(round.example.word.startsWith(round.letter)).toBe(true)
    used.add(round.letter)
  }
  expect(Object.keys(EXAMPLE_WORDS)).toHaveLength(20)
})
