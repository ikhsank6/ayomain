export type Fruit = 'banana' | 'apple' | 'orange'
const fruits: Fruit[] = ['banana', 'apple', 'orange']

export function generateRound(level: number, rng: () => number) {
  return { target: level, fruit: level === 3 ? 'banana' as const : fruits[Math.floor(rng() * fruits.length)], boardCount: level + 2 + Math.floor(rng() * 3) }
}

export function evaluate(target: number, inBasket: number): 'correct' | 'more' | 'less' {
  if (target === inBasket) return 'correct'
  return inBasket > target ? 'more' : 'less'
}

export function scoreRun(levelsDone: number, hintsUsed: number): number {
  return Math.max(levelsDone * 50, levelsDone * 100 - hintsUsed * 10)
}
