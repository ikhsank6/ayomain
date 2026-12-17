import { findGame } from '../games'

export const tractorHome = { x: 10.75, z: 11.3 }
export const tractorReach = 1.85
export const lake = { x: -16.4, z: 13.3, radiusX: 4.55, radiusZ: 3.55 }
export const fishingSpot = { x: lake.x, z: lake.z + lake.radiusZ + 0.9 }
export const fishingFloat = { x: lake.x + 1.05, z: lake.z + lake.radiusZ - 1.6 }
export type FishingPhase = 'waiting' | 'bite'

export function isNearFishingSpot(x: number, z: number) {
  return Math.hypot(x - fishingSpot.x, z - fishingSpot.z) <= 1.1
}

export const places = [
  { slug: 'counting-fruits', name: 'Lapak Buah', symbol: '🍊', color: 'orange', x: -7.1, z: -0.8, entrance: [-6.8, 1.65] },
  { slug: 'animal-matching', name: 'Peternakan', symbol: '🐮', color: 'green', x: 0, z: -4.9, entrance: [0.5, -1.75] },
  { slug: 'alphabet-learning', name: 'Stasiun Huruf', symbol: '🚂', color: 'purple', x: 6.9, z: 0.1, entrance: [6.45, 2.65] },
  { slug: 'hijaiyah-learning', name: 'Taman Hijaiyah', symbol: '🕌', color: 'teal', x: -6.8, z: 12.0, entrance: [-6.5, 14.6] },
  { slug: 'shape-builder', name: 'Bengkel Balok', symbol: '🧱', color: 'blue', x: 19.2, z: 1.4, entrance: [19.0, 4.4] },
  { slug: 'kart-racing', name: 'Sirkuit Kart', symbol: '🏎️', color: 'red', x: -19.2, z: -0.8, entrance: [-18.8, 1.8] },
  { slug: 'pattern-play', name: 'Taman Pola', symbol: '🟣', color: 'pink', x: -1.3, z: 17.25, entrance: [-1.05, 19.55] },
].map(place => ({ ...place, game: findGame(place.slug)! }))

export type Place = typeof places[number]

const farm = places[1]
export const fencePostSpacing = 0.62
export const fencePostWidth = 0.15
export const fences = [
  { x: 12.45, z: 11.35, spans: 14, axis: 'x' },
  { x: 12.55, z: 22.7, spans: 14, axis: 'x' },
  { x: 21.65, z: 18.25, spans: 7, axis: 'z' },
  { x: farm.x - 3.25, z: farm.z + 2.1, spans: 4, axis: 'x' },
  { x: farm.x + 1.13, z: farm.z + 2.07, spans: 4, axis: 'x' },
  { x: farm.x - 3.25, z: farm.z + 0.25, spans: 3, axis: 'z' },
  { x: farm.x + 3.61, z: farm.z - 0.42, spans: 4, axis: 'z' },
].map(fence => {
  const length = fence.spans * fencePostSpacing
  return { ...fence, endX: fence.x + (fence.axis === 'x' ? length : 0), endZ: fence.z + (fence.axis === 'z' ? length : 0) }
})
