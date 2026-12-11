const words = {
  A: ['Apel', '🍎'], B: ['Bola', '⚽'], C: ['Ceri', '🍒'], D: ['Daun', '🍃'], E: ['Ember', '🪣'],
  F: ['Foto', '📷'], G: ['Gajah', '🐘'], H: ['Helikopter', '🚁'], I: ['Ikan', '🐟'], J: ['Jeruk', '🍊'],
  K: ['Kucing', '🐱'], L: ['Lampu', '💡'], M: ['Mangga', '🥭'], N: ['Nanas', '🍍'], O: ['Ombak', '🌊'],
  P: ['Pisang', '🍌'], Q: ['Quran', '📖'], R: ['Rumah', '🏠'], S: ['Sapi', '🐄'], T: ['Topi', '👒'],
}
export const EXAMPLE_WORDS = Object.fromEntries(Object.entries(words).map(([letter, [word, imageKey]]) => [letter, { word, imageKey }]))

export function buildRound(level: number, rng: () => number, used: ReadonlySet<string> = new Set()) {
  const letters = Object.keys(EXAMPLE_WORDS).slice(0, level <= 3 ? 10 : 20)
  const targets = letters.filter(letter => !used.has(letter))
  const pool = targets.length ? targets : letters
  const letter = pool[Math.floor(rng() * pool.length)]
  letters.splice(letters.indexOf(letter), 1)
  const count = level <= 2 ? 2 : 3
  const options = Array.from({ length: count - 1 }, () => letters.splice(Math.floor(rng() * letters.length), 1)[0])
  options.splice(Math.floor(rng() * count), 0, letter)
  return { letter, options, example: EXAMPLE_WORDS[letter] }
}

