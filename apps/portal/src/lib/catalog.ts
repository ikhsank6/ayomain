import { ref } from 'vue'
import type { Game, Paginated } from '@platform/shared-types'
import { categories, listGames } from './games'
import { playCounts } from './local-data'

export function useCatalog() {
  const games = ref<Game[]>([])
  const meta = ref<Paginated<Game>['meta']>()

  function load(filters: Record<string, string | number | undefined> = {}) {
    let counts = new Map<string, number>()
    if (filters.sort === 'popular') {
      try { counts = playCounts() } catch { /* The catalog is available without browser storage. */ }
    }
    const result = listGames(filters, counts)
    games.value = result.data
    meta.value = result.meta
  }

  return { games, categories, meta, load }
}
