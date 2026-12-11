export const crops = {
  tomato: { name: 'Tomat', icon: '🍅', growthMs: 42_000 },
  carrot: { name: 'Wortel', icon: '🥕', growthMs: 36_000 },
} as const

export type Crop = keyof typeof crops
export type CropCounts = Record<Crop, number>
export type Plant = { crop: Crop; remainingMs: number; wateredAt?: number }
export type Garden = {
  plots: (Plant | null)[]
  basket: CropCounts
  delivered: CropCounts
  lastGrowthAt?: number
}

export const plotSize = 0.82
const plotSpacing = 0.96
const bedCenters = [3.0, 5.55, 8.1]
export const gardenBedZ = 5.65
export const gardenEntrance = { x: 2.52, z: 7.14 }

export const plotPositions = bedCenters.flatMap(x =>
  [-1, 1].flatMap(row => [-1, 1].map(column => ({
    x: x + column * plotSpacing / 2,
    z: gardenBedZ + row * plotSpacing / 2,
  }))),
)

export function isGardenGround(x: number, z: number) {
  return x > 1.8 && x < 9.4 && z > 4.4 && z < 7.75
}

export function newGarden(): Garden {
  return {
    plots: plotPositions.map(() => null),
    basket: { tomato: 0, carrot: 0 },
    delivered: { tomato: 0, carrot: 0 },
  }
}

export function plantStage(plant: Plant | null) {
  if (!plant) return 'empty'
  if (plant.wateredAt === undefined) return 'seed'
  if (!plant.remainingMs) return 'ripe'
  return plant.remainingMs > crops[plant.crop].growthMs / 2 ? 'sprout' : 'leafy'
}

export type GardenAction =
  | { type: 'plant'; plot: number; crop: Crop }
  | { type: 'water' | 'harvest'; plot: number }
  | { type: 'deliver' }

export function useGardenAction(garden: Garden, action: GardenAction, now: number) {
  if (action.type === 'deliver') {
    if (!garden.basket.tomato && !garden.basket.carrot) return false
    garden.delivered.tomato += garden.basket.tomato
    garden.delivered.carrot += garden.basket.carrot
    garden.basket = { tomato: 0, carrot: 0 }
    return true
  }

  const plant = garden.plots[action.plot]
  if (action.type === 'plant' && plant === null) {
    garden.plots[action.plot] = { crop: action.crop, remainingMs: crops[action.crop].growthMs }
    return true
  }
  if (!plant) return false
  if (action.type === 'water' && plantStage(plant) === 'seed') {
    plant.wateredAt = now
    return true
  }
  if (action.type === 'harvest' && plantStage(plant) === 'ripe') {
    garden.basket[plant.crop]++
    garden.plots[action.plot] = null
    return true
  }
  return false
}

export function hasGrowingPlants(garden: Garden) {
  return garden.plots.some(plant => plant?.wateredAt !== undefined && plant.remainingMs > 0)
}

export function growGarden(garden: Garden, start: number, end: number) {
  const lastGrowth = garden.lastGrowthAt ?? start
  if (end <= start || end <= lastGrowth) return false
  let changed = false
  for (const plant of garden.plots) {
    if (plant?.wateredAt === undefined || !plant.remainingMs) continue
    const elapsed = end - Math.max(start, lastGrowth, plant.wateredAt)
    if (elapsed <= 0) continue
    plant.remainingMs = Math.max(0, plant.remainingMs - elapsed)
    changed = true
  }
  if (changed) garden.lastGrowthAt = end
  return changed
}
