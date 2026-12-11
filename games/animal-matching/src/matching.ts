export const ANIMALS = { kucing: '🐈', anjing: '🐕', sapi: '🐄', ayam: '🐓', bebek: '🦆', kuda: '🐎', kambing: '🐐', kelinci: '🐇' }
export type AnimalId = keyof typeof ANIMALS

export function buildRound(level: number, difficulty: 0 | 1 | 2, rng: () => number, used: readonly AnimalId[] = []) {
  const animals = Object.keys(ANIMALS) as AnimalId[]
  const hiding = animals.filter(animal => !used.includes(animal))
  const target = hiding[(level - 1 + Math.floor(rng() * hiding.length)) % hiding.length]
  const choices = animals.filter(animal => animal !== target)
  const options = Array.from({ length: 1 + difficulty }, () => choices.splice(Math.floor(rng() * choices.length), 1)[0])
  options.splice(Math.floor(rng() * (options.length + 1)), 0, target)
  return { target, options }
}

export function nextDifficulty(correctStreak: number, current: 0 | 1 | 2): 0 | 1 | 2 {
  return (correctStreak >= 3 ? Math.min(2, current + 1) : current) as 0 | 1 | 2
}
