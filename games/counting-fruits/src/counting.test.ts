import { expect, test } from 'vitest'
import { evaluate, generateRound, scoreRun } from './counting'

test('counting rounds teach one through five and include three bananas', () => {
  expect(generateRound(3, () => 0.2)).toEqual({ target: 3, fruit: 'banana', boardCount: 5 })
  expect(generateRound(5, () => 0.99)).toEqual({ target: 5, fruit: 'orange', boardCount: 9 })
  expect([evaluate(3, 2), evaluate(3, 3), evaluate(3, 4)]).toEqual(['less', 'correct', 'more'])
  expect(scoreRun(5, 3)).toBe(470)
  expect(scoreRun(5, 100)).toBe(250)
})
