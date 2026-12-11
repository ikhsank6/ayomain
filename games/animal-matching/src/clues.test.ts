import { expect, test } from 'vitest'
import { clueFor, RIDDLES } from './clues'
import { ANIMALS, type AnimalId } from './matching'

test('the three clue kinds take turns', () => {
  expect([1, 2, 3, 4, 5, 6].map(clueFor)).toEqual(['peek', 'shadow', 'riddle', 'peek', 'shadow', 'riddle'])
})

test('every animal has a riddle that does not give away its name, and a sound', () => {
  for (const animal of Object.keys(ANIMALS) as AnimalId[]) {
    expect(RIDDLES[animal].text).not.toBe('')
    expect(RIDDLES[animal].text.toLowerCase()).not.toContain(animal)
    expect(RIDDLES[animal].sound).not.toBe('')
  }
})
