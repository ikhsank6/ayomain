export const fishSpecies = {
  goldfish: { name: 'Ikan Mas', color: '#d87726' },
  tilapia: { name: 'Ikan Nila', color: '#52649a' },
  catfish: { name: 'Ikan Lele', color: '#6b536f' },
  gourami: { name: 'Ikan Gurami', color: '#348774' },
  koi: { name: 'Ikan Koi', color: '#ce4b35' },
} as const

export type FishSpecies = keyof typeof fishSpecies
export const fishTypes = Object.keys(fishSpecies) as FishSpecies[]

export function createFishDraw(random = Math.random) {
  let deck: FishSpecies[] = []
  let previous: FishSpecies | undefined
  return () => {
    if (!deck.length) {
      deck = [...fishTypes]
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1))
        const chosen = deck[j]
        deck[j] = deck[i]
        deck[i] = chosen
      }
      const last = deck.length - 1
      if (deck[last] === previous) {
        deck[last] = deck[0]
        deck[0] = previous
      }
    }
    previous = deck.pop()!
    return previous
  }
}
