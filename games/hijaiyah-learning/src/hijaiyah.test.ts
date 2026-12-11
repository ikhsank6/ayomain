import { expect, test } from 'vitest'
import { buildRound, HIJAIYAH_LETTERS, modeFor, optionCount } from './hijaiyah'

test('includes all 28 hijaiyah letters with complete vocabulary metadata', () => {
  expect(HIJAIYAH_LETTERS).toHaveLength(28)
  expect(new Set(HIJAIYAH_LETTERS.map(item => item.id)).size).toBe(28)
  expect(new Set(HIJAIYAH_LETTERS.map(item => item.glyph)).size).toBe(28)
  for (const letter of HIJAIYAH_LETTERS) {
    expect(letter.glyph.length).toBeGreaterThan(0)
    expect(letter.name.length).toBeGreaterThan(0)
    expect(letter.word.length).toBeGreaterThan(0)
    expect(letter.meaning.length).toBeGreaterThan(0)
    expect(letter.emoji.length).toBeGreaterThan(0)
  }
})

test('alternates modes across 6 rounds without repeating targets', () => {
  expect([1, 2, 3, 4, 5, 6].map(modeFor)).toEqual([
    'listen', 'shadow', 'word', 'listen', 'shadow', 'word',
  ])
  const used = new Set<string>()
  for (let level = 1; level <= 6; level++) {
    const round = buildRound(level, () => 0.37, used)
    expect(used.has(round.target.id)).toBe(false)
    expect(round.options).toContain(round.target)
    expect(new Set(round.options.map(item => item.id)).size).toBe(optionCount(level))
    used.add(round.target.id)
  }
})
