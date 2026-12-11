import type { Category, Game, Orientation, Paginated } from '@platform/shared-types'
import counting from '../../../../games/counting-fruits/public/manifest.json'
import animals from '../../../../games/animal-matching/public/manifest.json'
import alphabet from '../../../../games/alphabet-learning/public/manifest.json'
import hijaiyah from '../../../../games/hijaiyah-learning/public/manifest.json'

const categoryList: Omit<Category, 'games_count'>[] = [
  { id: 1, slug: 'matematika', name: 'Matematika' },
  { id: 2, slug: 'bahasa', name: 'Bahasa' },
  { id: 3, slug: 'lingkungan', name: 'Lingkungan' },
  { id: 4, slug: 'logika', name: 'Logika' },
  { id: 5, slug: 'memori', name: 'Memori' },
  { id: 6, slug: 'kreativitas', name: 'Kreativitas' },
]

type GameInfo = Pick<Game, 'description' | 'learning_objectives' | 'how_to_play' | 'estimated_minutes' | 'category'>
type Manifest = Omit<typeof counting, 'orientation'> & { orientation: Orientation }

function game(manifest: Manifest, info: GameInfo): Game {
  return {
    ...info,
    slug: manifest.id,
    title: manifest.name,
    min_age: manifest.minAge,
    max_age: manifest.maxAge,
    max_score: manifest.maxScore,
    levels: manifest.levels,
    orientation: manifest.orientation,
    difficulty: 'easy',
    thumbnail_url: import.meta.env.BASE_URL + 'art/' + manifest.id + '.webp',
    entry_url: import.meta.env.BASE_URL + 'bundles/' + manifest.id + '/' + manifest.entry,
    capabilities: manifest.capabilities,
  }
}

const games = [
  game(counting as Manifest, {
    category: categoryList[0],
    description: 'Layani pesanan di lapak buah sambil belajar berhitung.',
    learning_objectives: 'Mengenal angka 1–5 dan menghitung benda.',
    how_to_play: 'Pilih buah di peti untuk mengisi keranjang. Pesanan siap saat jumlahnya pas.',
    estimated_minutes: 4,
  }),
  game(animals as Manifest, {
    category: categoryList[2],
    description: 'Temukan hewan yang cocok dengan bayangannya.',
    learning_objectives: 'Mengenali nama dan bentuk hewan yang sering dijumpai.',
    how_to_play: 'Dengarkan nama hewan, lihat bayangannya, lalu ketuk gambar hewan yang cocok.',
    estimated_minutes: 4,
  }),
  game(alphabet as Manifest, {
    category: categoryList[1],
    description: 'Muat huruf dan barang ke kereta sambil mengenal kata sehari-hari.',
    learning_objectives: 'Mengenali bentuk huruf kapital dan bunyi awal kata.',
    how_to_play: 'Perhatikan huruf di peti gerbong. Ketuk balok dengan huruf yang sama untuk membuka kejutan di dalam peti.',
    estimated_minutes: 5,
  }),
  game(hijaiyah as Manifest, {
    category: categoryList[1],
    description: 'Nyalakan enam lentera bintang di taman sambil mengenal huruf Hijaiyah.',
    learning_objectives: 'Mengenali bentuk, titik, dan bunyi huruf Hijaiyah beserta kosakata awalnya.',
    how_to_play: 'Perhatikan petunjuk di lentera taman, lalu ketuk batu huruf Hijaiyah yang sesuai.',
    estimated_minutes: 5,
  }),
]

export const categories = categoryList.map(category => ({
  ...category,
  games_count: games.filter(game => game.category.id === category.id).length,
}))

export function findGame(slug: string) {
  return games.find(game => game.slug === slug)
}

export function paginate<T>(items: T[], page = 1, perPage = 20): Paginated<T> {
  const per_page = Math.max(1, Math.min(100, Math.trunc(perPage) || 20))
  const last_page = Math.max(1, Math.ceil(items.length / per_page))
  page = Math.max(1, Math.min(last_page, Math.trunc(page) || 1))
  const start = (page - 1) * per_page
  return { data: items.slice(start, start + per_page), meta: { page, per_page, last_page, total: items.length } }
}

type Filters = Record<string, string | number | undefined>

export function listGames(filters: Filters, counts: Map<string, number>) {
  const age = Number(filters.age)
  const search = String(filters.q ?? '').trim().toLocaleLowerCase('id-ID')
  const matching = games.filter(game =>
    game.title.toLocaleLowerCase('id-ID').includes(search)
    && (!filters.category || game.category.slug === filters.category)
    && (!age || (age >= game.min_age && age <= game.max_age))
    && (!filters.difficulty || game.difficulty === filters.difficulty),
  )
  if (filters.sort === 'popular') matching.sort((a, b) => (counts.get(b.slug) ?? 0) - (counts.get(a.slug) ?? 0))
  return paginate(matching, Number(filters.page), Number(filters.per_page))
}
