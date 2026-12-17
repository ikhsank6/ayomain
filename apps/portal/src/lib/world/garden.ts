export const crops = {
  tomato: { name: 'Tomat', icon: '🍅', growthMs: 42_000 },
  carrot: { name: 'Wortel', icon: '🥕', growthMs: 36_000 },
  strawberry: { name: 'Stroberi', icon: '🍓', growthMs: 30_000 },
  palm: { name: 'Sawit', icon: '🌴', growthMs: 58_000 },
} as const

export type Crop = keyof typeof crops
export const cropTypes = Object.keys(crops) as Crop[]
export type CropCounts = Record<Crop, number>
export type FieldPlot = `${number},${number}`
export type GardenPlot = number | FieldPlot
export type GardenTool = 'hoe' | 'seed' | 'water' | 'harvest'
export type Plant = { crop: Crop; remainingMs: number; wateredAt?: number; regrowing?: boolean }
export type Garden = {
  plots: (Plant | null)[]
  field?: Partial<Record<FieldPlot, Plant | null>>
  basket: CropCounts
  delivered: CropCounts
  lastGrowthAt?: number
}
export type StoredGarden = Omit<Garden, 'basket' | 'delivered'> & {
  basket: Partial<CropCounts>
  delivered: Partial<CropCounts>
}

export const plotSize = 0.82
const plotSpacing = 0.96
const bedCenters = [3.0, 5.55, 8.1]
export const gardenBedZ = 5.65
export const gardenEntrance = { x: 2.52, z: 7.14 }
export const orchardEntrance = { x: 12.05, z: 12 }
export const orchardParking = { x: 11.13, z: 14.65 }
export const orchardField = { x: 12.45, z: 11.4, width: 9.1, depth: 11.2 }

export const plotPositions = bedCenters.flatMap(x =>
  [-1, 1].flatMap(row => [-1, 1].map(column => ({
    x: x + column * plotSpacing / 2,
    z: gardenBedZ + row * plotSpacing / 2,
  }))),
)

// Players choose any tile in the open meadow south of the existing beds.
export const fieldPlots = new Map<FieldPlot, { x: number; z: number }>()
for (let x = 4; x <= 9; x++) {
  for (let z = 8; z <= 12; z++) fieldPlots.set(`${x},${z}`, { x, z })
}
for (let x = 13; x <= 21; x += 2) {
  for (let z = 12; z <= 22; z += 2) fieldPlots.set(`${x},${z}`, { x, z })
}

export function isNearOrchard(x: number, z: number) {
  return x >= orchardField.x - 1.4 && x <= orchardField.x + orchardField.width + 1.2 &&
    z >= orchardField.z - 1.1 && z <= orchardField.z + orchardField.depth + 1.1
}

export function fieldPlotAt(x: number, z: number): FieldPlot | undefined {
  const id: FieldPlot = `${Math.round(x)},${Math.round(z)}`
  return fieldPlots.has(id) ? id : undefined
}

export function plotPosition(plot: GardenPlot) {
  return typeof plot === 'number' ? plotPositions[plot] : fieldPlots.get(plot)
}

export function plotPlant(garden: Garden | undefined, plot: GardenPlot) {
  return typeof plot === 'number' ? garden?.plots[plot] : garden?.field?.[plot]
}

export function isGardenGround(x: number, z: number) {
  return (x > 1.8 && x < 9.4 && z > 4.4 && z < 7.75) || fieldPlotAt(x, z) !== undefined || isNearOrchard(x, z)
}

const emptyCounts = (): CropCounts => ({ tomato: 0, carrot: 0, strawberry: 0, palm: 0 })

export function restoreGarden(saved?: StoredGarden): Garden {
  if (!saved) return newGarden()
  return { ...saved, basket: { ...emptyCounts(), ...saved.basket }, delivered: { ...emptyCounts(), ...saved.delivered } }
}

export function newGarden(): Garden {
  return {
    plots: plotPositions.map(() => null),
    basket: emptyCounts(),
    delivered: emptyCounts(),
  }
}

export function plantStage(plant: Plant | null | undefined) {
  if (plant === undefined) return 'grass'
  if (plant === null) return 'empty'
  if (plant.wateredAt === undefined) return 'seed'
  if (!plant.remainingMs) return 'ripe'
  return plant.remainingMs > crops[plant.crop].growthMs / 2 ? 'sprout' : 'leafy'
}

export type GardenAction =
  | { type: 'plant'; plot: GardenPlot; crop: Crop }
  | { type: 'hoe'; plot: FieldPlot }
  | { type: 'water' | 'harvest'; plot: GardenPlot }
  | { type: 'deliver' }

export function useGardenAction(garden: Garden, action: GardenAction, now: number) {
  if (action.type === 'deliver') {
    if (cropTypes.every(crop => !garden.basket[crop])) return false
    for (const crop of cropTypes) garden.delivered[crop] += garden.basket[crop]
    garden.basket = emptyCounts()
    return true
  }

  const { plot } = action
  const plant = plotPlant(garden, plot)
  if (action.type === 'hoe') {
    if (!fieldPlots.has(action.plot) || plant !== undefined) return false
    garden.field ??= {}
    garden.field[action.plot] = null
    return true
  }

  function setPlant(value: Plant | null) {
    if (typeof plot === 'number') garden.plots[plot] = value
    else if (garden.field) garden.field[plot] = value
  }
  if (action.type === 'plant' && plant === null) {
    setPlant({ crop: action.crop, remainingMs: crops[action.crop].growthMs })
    return true
  }
  if (!plant) return false
  if (action.type === 'water' && plantStage(plant) === 'seed') {
    plant.wateredAt = now
    return true
  }
  if (action.type === 'harvest' && plantStage(plant) === 'ripe') {
    garden.basket[plant.crop]++
    setPlant(plant.crop === 'palm' ? { ...plant, remainingMs: 32_000, wateredAt: now, regrowing: true } : null)
    return true
  }
  return false
}

function plants(garden: Garden) {
  return [...garden.plots, ...Object.values(garden.field ?? {})]
}

export function hasGrowingPlants(garden: Garden) {
  return plants(garden).some(plant => plant?.wateredAt !== undefined && plant.remainingMs > 0)
}

export function growGarden(garden: Garden, start: number, end: number) {
  const lastGrowth = garden.lastGrowthAt ?? start
  if (end <= start || end <= lastGrowth) return false
  let changed = false
  for (const plant of plants(garden)) {
    if (plant?.wateredAt === undefined || !plant.remainingMs) continue
    const elapsed = end - Math.max(start, lastGrowth, plant.wateredAt)
    if (elapsed <= 0) continue
    plant.remainingMs = Math.max(0, plant.remainingMs - elapsed)
    changed = true
  }
  if (changed) garden.lastGrowthAt = end
  return changed
}
