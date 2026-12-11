export interface HijaiyahLetter {
  id: string
  glyph: string
  name: string
  word: string
  meaning: string
  emoji: string
  group: readonly string[]
}

export type HijaiyahMode = 'listen' | 'shadow' | 'word'

export const HIJAIYAH_LETTERS: readonly HijaiyahLetter[] = [
  { id: 'alif', glyph: 'ا', name: 'Alif', word: 'Asad', meaning: 'Singa', emoji: '🦁', group: ['lam', 'kaf'] },
  { id: 'ba', glyph: 'ب', name: 'Ba', word: 'Bait', meaning: 'Rumah', emoji: '🏠', group: ['ta', 'tsa', 'nun'] },
  { id: 'ta', glyph: 'ت', name: 'Ta', word: 'Tamar', meaning: 'Kurma', emoji: '🌴', group: ['ba', 'tsa', 'ya'] },
  { id: 'tsa', glyph: 'ث', name: 'Tsa', word: 'Tsalj', meaning: 'Salju', emoji: '❄️', group: ['ba', 'ta', 'syin'] },
  { id: 'jim', glyph: 'ج', name: 'Jim', word: 'Jamal', meaning: 'Unta', emoji: '🐪', group: ['ha', 'kha'] },
  { id: 'ha', glyph: 'ح', name: 'Ha', word: 'Hishan', meaning: 'Kuda', emoji: '🐴', group: ['jim', 'kha'] },
  { id: 'kha', glyph: 'خ', name: 'Kha', word: 'Khubz', meaning: 'Roti', emoji: '🍞', group: ['jim', 'ha'] },
  { id: 'dal', glyph: 'د', name: 'Dal', word: 'Dik', meaning: 'Ayam', emoji: '🐓', group: ['dzal', 'ra'] },
  { id: 'dzal', glyph: 'ذ', name: 'Dzal', word: 'Dzahab', meaning: 'Emas', emoji: '🪙', group: ['dal', 'zai'] },
  { id: 'ra', glyph: 'ر', name: 'Ra', word: 'Rumman', meaning: 'Delima', emoji: '🍎', group: ['zai', 'dal'] },
  { id: 'zai', glyph: 'ز', name: 'Zai', word: 'Zaitun', meaning: 'Zaitun', emoji: '🫒', group: ['ra', 'dzal'] },
  { id: 'sin', glyph: 'س', name: 'Sin', word: 'Samak', meaning: 'Ikan', emoji: '🐟', group: ['syin', 'shad'] },
  { id: 'syin', glyph: 'ش', name: 'Syin', word: 'Syams', meaning: 'Matahari', emoji: '☀️', group: ['sin', 'tsa'] },
  { id: 'shad', glyph: 'ص', name: 'Shad', word: 'Shubh', meaning: 'Pagi', emoji: '🌅', group: ['dhad', 'sin'] },
  { id: 'dhad', glyph: 'ض', name: 'Dhad', word: 'Dhifda', meaning: 'Katak', emoji: '🐸', group: ['shad', 'tha'] },
  { id: 'tha', glyph: 'ط', name: 'Tha', word: 'Thair', meaning: 'Burung', emoji: '🐦', group: ['zha', 'dhad'] },
  { id: 'zha', glyph: 'ظ', name: 'Zha', word: 'Zharf', meaning: 'Amplop', emoji: '✉️', group: ['tha', 'dzal'] },
  { id: 'ain', glyph: 'ع', name: 'Ain', word: 'Inab', meaning: 'Anggur', emoji: '🍇', group: ['ghain', 'ha'] },
  { id: 'ghain', glyph: 'غ', name: 'Ghain', word: 'Ghaim', meaning: 'Awan', emoji: '☁️', group: ['ain', 'kha'] },
  { id: 'fa', glyph: 'ف', name: 'Fa', word: 'Fil', meaning: 'Gajah', emoji: '🐘', group: ['qaf', 'waw'] },
  { id: 'qaf', glyph: 'ق', name: 'Qaf', word: 'Qamar', meaning: 'Bulan', emoji: '🌙', group: ['fa', 'waw'] },
  { id: 'kaf', glyph: 'ك', name: 'Kaf', word: 'Kitab', meaning: 'Buku', emoji: '📖', group: ['lam', 'alif'] },
  { id: 'lam', glyph: 'ل', name: 'Lam', word: 'Lail', meaning: 'Malam', emoji: '🌌', group: ['alif', 'kaf'] },
  { id: 'mim', glyph: 'م', name: 'Mim', word: 'Masjid', meaning: 'Masjid', emoji: '🕌', group: ['ha2', 'waw'] },
  { id: 'nun', glyph: 'ن', name: 'Nun', word: 'Najm', meaning: 'Bintang', emoji: '⭐', group: ['ba', 'ta'] },
  { id: 'ha2', glyph: 'ه', name: 'Ha', word: 'Hadiyah', meaning: 'Hadiah', emoji: '🎁', group: ['mim', 'waw'] },
  { id: 'waw', glyph: 'و', name: 'Waw', word: 'Ward', meaning: 'Mawar', emoji: '🌹', group: ['fa', 'qaf'] },
  { id: 'ya', glyph: 'ي', name: 'Ya', word: 'Yad', meaning: 'Tangan', emoji: '🖐️', group: ['ba', 'ta', 'nun'] },
]

const EARLY_POOL = ['alif', 'ba', 'ta', 'jim', 'dal', 'ra', 'sin', 'mim', 'nun', 'waw', 'ya', 'kaf']
const BY_ID = new Map(HIJAIYAH_LETTERS.map(item => [item.id, item]))
const MODES: readonly HijaiyahMode[] = ['listen', 'shadow', 'word']

export function modeFor(level: number): HijaiyahMode {
  return MODES[(Math.max(1, level) - 1) % MODES.length]
}

export function optionCount(level: number) {
  if (level <= 2) return 2
  if (level <= 4) return 3
  return 4
}

export function buildRound(level: number, rng: () => number, used: ReadonlySet<string> = new Set()) {
  const poolSource = level <= 2
    ? HIJAIYAH_LETTERS.filter(item => EARLY_POOL.includes(item.id))
    : level <= 4
      ? HIJAIYAH_LETTERS.slice(0, 18)
      : HIJAIYAH_LETTERS

  const unused = poolSource.filter(item => !used.has(item.id))
  const candidates = unused.length ? unused : poolSource
  const target = candidates[Math.floor(rng() * candidates.length)]
  const count = optionCount(level)

  const chosen = [target]
  const usedIds = new Set([target.id])

  // Prefer at least one visual look-alike sibling so children inspect dots and curves.
  const siblings = target.group.map(id => BY_ID.get(id)).filter((item): item is HijaiyahLetter => Boolean(item && !usedIds.has(item.id)))
  if (siblings.length) {
    const sibling = siblings[Math.floor(rng() * siblings.length)]
    chosen.push(sibling)
    usedIds.add(sibling.id)
  }

  const remaining = HIJAIYAH_LETTERS.filter(item => !usedIds.has(item.id))
  while (chosen.length < count && remaining.length) {
    const pick = remaining.splice(Math.floor(rng() * remaining.length), 1)[0]
    chosen.push(pick)
  }

  // Deterministic Fisher-Yates shuffle using rng
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[chosen[i], chosen[j]] = [chosen[j], chosen[i]]
  }

  return { target, options: chosen, mode: modeFor(level) }
}
