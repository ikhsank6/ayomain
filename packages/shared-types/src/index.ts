export interface Paginated<T> { data: T[]; meta: { page: number; per_page: number; total: number; last_page: number } }
export interface Category { id: number; slug: string; name: string; games_count: number }
export type Orientation = 'any' | 'portrait' | 'landscape'
export interface Game {
  slug: string; title: string; description: string; learning_objectives: string; how_to_play: string
  estimated_minutes: number; min_age: number; max_age: number; difficulty: 'easy' | 'medium' | 'hard'
  thumbnail_url: string; category: Omit<Category, 'games_count'>; orientation: Orientation
  entry_url: string; max_score: number; levels: number; capabilities: string[]
}
export interface Child { id: string; display_name: string; age_years: number; avatar: string }
export interface GameResult { score: number; stars: number; completedLevels: number; accuracy?: number }

export const PROTOCOL = 'ayomain.game.v1'
export const GAME_EVENTS = ['game_started', 'instruction_replayed', 'level_started', 'level_completed', 'hint_used', 'game_paused', 'game_resumed', 'game_error'] as const
export type GameEventType = typeof GAME_EVENTS[number]
export type GameToPortal =
  | { protocol: typeof PROTOCOL; type: 'sdk:ready'; gameId: string; sdkVersion: string }
  | { protocol: typeof PROTOCOL; type: 'sdk:progress'; event: GameEventType; level?: number }
  | { protocol: typeof PROTOCOL; type: 'sdk:completed'; summary: GameResult }
  | { protocol: typeof PROTOCOL; type: 'sdk:exit-request' }
  | { protocol: typeof PROTOCOL; type: 'sdk:error'; code: string }
export type PortalToGame =
  | { protocol: typeof PROTOCOL; type: 'portal:init' }
  | { protocol: typeof PROTOCOL; type: 'portal:pause'; showOverlay?: boolean }
  | { protocol: typeof PROTOCOL; type: 'portal:resume' }
  | { protocol: typeof PROTOCOL; type: 'portal:mute'; muted: boolean }

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function integer(value: unknown, min: number, max = Infinity): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max
}
export function isGameToPortal(input: unknown): input is GameToPortal {
  if (!record(input) || input.protocol !== PROTOCOL) return false
  switch (input.type) {
    case 'sdk:ready': return typeof input.gameId === 'string' && typeof input.sdkVersion === 'string'
    case 'sdk:progress': return GAME_EVENTS.includes(input.event as GameEventType) && (input.level === undefined || integer(input.level, 1, 499))
    case 'sdk:completed': {
      const result = input.summary
      return record(result) && integer(result.score, 0) && integer(result.stars, 1, 3)
        && integer(result.completedLevels, 1, 499)
        && (result.accuracy === undefined || (typeof result.accuracy === 'number' && result.accuracy >= 0 && result.accuracy <= 1))
    }
    case 'sdk:exit-request': return true
    case 'sdk:error': return typeof input.code === 'string'
    default: return false
  }
}
export function isPortalToGame(input: unknown): input is PortalToGame {
  if (!record(input) || input.protocol !== PROTOCOL) return false
  switch (input.type) {
    case 'portal:init': return true
    case 'portal:pause': return input.showOverlay === undefined || typeof input.showOverlay === 'boolean'
    case 'portal:resume': return true
    case 'portal:mute': return typeof input.muted === 'boolean'
    default: return false
  }
}
