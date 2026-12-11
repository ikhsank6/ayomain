import { findGame } from '../games'

export const places = [
  { slug: 'counting-fruits', name: 'Lapak Buah', symbol: '🍊', color: 'orange', x: -7.1, z: -0.8, entrance: [-6.8, 1.65] },
  { slug: 'animal-matching', name: 'Peternakan', symbol: '🐮', color: 'green', x: 0, z: -4.9, entrance: [0.5, -1.75] },
  { slug: 'alphabet-learning', name: 'Stasiun Huruf', symbol: '🚂', color: 'purple', x: 6.9, z: 0.1, entrance: [6.45, 2.65] },
].map(place => ({ ...place, game: findGame(place.slug)! }))

export type Place = typeof places[number]
