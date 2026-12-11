import { expect, test } from 'vitest'
import { type AnimalId, buildRound, nextDifficulty } from './matching'

test('every round offers unique pictures containing the named animal', () => {
  for (const difficulty of [0, 1, 2] as const) {
    const round = buildRound(4, difficulty, () => 0.25)
    expect(round.options).toContain(round.target)
    expect(new Set(round.options).size).toBe(difficulty + 2)
  }
  expect(nextDifficulty(2, 0)).toBe(0)
  expect(nextDifficulty(3, 0)).toBe(1)
  expect(nextDifficulty(9, 2)).toBe(2)
})

test('an animal already found does not hide again', () => {
  expect(buildRound(1, 0, () => 0).target).toBe('kucing')
  const { target, options } = buildRound(1, 2, () => 0, ['kucing', 'anjing'])
  expect(target).toBe('sapi')
  expect(options).toContain('sapi')
  expect(new Set(options).size).toBe(4)
})
