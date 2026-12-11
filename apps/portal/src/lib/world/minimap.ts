import { gardenBedZ, gardenEntrance, orchardEntrance } from './garden'
import { places, tractorHome } from './places'

export type WorldPoint = { x: number; z: number }
export type AvatarPose = { x: number; z: number; heading: number; target?: WorldPoint; driving?: boolean }

export const worldBounds = { minX: -25, maxX: 31, minZ: -16, maxZ: 26 } as const
export const tractorClearance = 0.58
const buildingPadding = { x: 2.1, z: 1.24 } as const
const obstacleMargin = { x: 2.16, z: 1.3 } as const
const cornerOffset = { x: 2.38, z: 1.5 } as const

export function isInWorld(x: number, z: number) {
  return x > worldBounds.minX && x < worldBounds.maxX && z > worldBounds.minZ && z < worldBounds.maxZ
}

export function isMoveable(x: number, z: number, clearance = 0) {
  return isInWorld(x - clearance, z - clearance) && isInWorld(x + clearance, z + clearance) && !places.some(place =>
    Math.abs(x - place.x) < buildingPadding.x + clearance && Math.abs(z - place.z) < buildingPadding.z + clearance,
  )
}

export const worldWidth = worldBounds.maxX - worldBounds.minX
export const worldDepth = worldBounds.maxZ - worldBounds.minZ

export function toMinimapPercent(x: number, z: number) {
  return {
    x: Math.min(96, Math.max(4, ((x - worldBounds.minX) / worldWidth) * 100)),
    y: Math.min(95, Math.max(5, ((z - worldBounds.minZ) / worldDepth) * 100)),
  }
}

export function fromMinimapPercent(rx: number, rz: number): WorldPoint {
  return {
    x: worldBounds.minX + Math.min(1, Math.max(0, rx)) * worldWidth,
    z: worldBounds.minZ + Math.min(1, Math.max(0, rz)) * worldDepth,
  }
}

export interface MinimapLocation {
  id: string
  name: string
  symbol: string
  color: string
  x: number
  z: number
  pos: { x: number; y: number }
  target: WorldPoint
  labelSide: 'top' | 'bottom'
}

const labelSides: Record<string, 'top' | 'bottom'> = {
  'counting-fruits': 'bottom',
  'animal-matching': 'top',
  'alphabet-learning': 'top',
  'hijaiyah-learning': 'bottom',
}

export const minimapLocations: MinimapLocation[] = [
  ...places.map(place => ({
    id: place.slug,
    name: place.name,
    symbol: place.symbol,
    color: place.color,
    x: place.x,
    z: place.z,
    pos: toMinimapPercent(place.x, place.z),
    target: { x: place.entrance[0], z: place.entrance[1] },
    labelSide: labelSides[place.slug] ?? 'bottom',
  })),
  {
    id: 'garden',
    name: 'Kebun',
    symbol: '🌱',
    color: 'garden',
    x: 5.55,
    z: gardenBedZ,
    pos: toMinimapPercent(5.55, gardenBedZ),
    target: { x: gardenEntrance.x, z: gardenEntrance.z },
    labelSide: 'bottom',
  },
  ...[
    { id: 'tractor', name: 'Traktor', symbol: '🚜', color: 'tractor', ...tractorHome, target: tractorHome, labelSide: 'bottom' as const },
    { id: 'orchard', name: 'Kebun Sawit', symbol: '🌴', color: 'garden', x: 17.4, z: 16, target: orchardEntrance, labelSide: 'top' as const },
  ].map(loc => ({ ...loc, pos: toMinimapPercent(loc.x, loc.z) })),
]

export const minimapRoads = [
  'M -17 0.05 Q -12 1.4 -7.6 1.55 Q -4 2.7 0.8 1.75 Q 6.55 2.8 13.7 4.65 L 18.5 5.6',
  'M 0.5 -2.65 L 0.8 2.05 L -0.3 6.7 L 2.4 11.9 Q 2.7 20 6.5 24',
  'M -10.65 1.4 Q -8.35 -5.2 -2.65 -8.2 Q 2.95 -8.75 6.6 -7.3 L 11.9 -4.25',
  'M -0.24 6.95 L 3.5 7.13 L 8.9 6.98 Q 11.5 7.1 11.5 10.2 L 11.4 22.5 Q 12 23.8 15 23.8 L 23 23.8 Q 25 23.8 25 21 L 25 12 Q 25 8 20 8 Q 18.5 7 18 5.6',
  'M 11.4 17.25 L 24.8 17.25',
  'M 0.65 9.1 Q -1.5 12.4 -6.5 14.6',
] as const

export const minimapBeds = [3.0, 5.55, 8.1].map(x => ({
  x: x - 0.99,
  y: gardenBedZ - 0.99,
  width: 1.98,
  height: 1.98,
}))

export const minimapBuildings = places.map(place => ({
  id: place.slug,
  x: place.x - 1.95,
  y: place.z - 1.15,
  width: 3.9,
  height: 2.3,
  color: place.color,
}))

function segmentHitsBox(a: WorldPoint, b: WorldPoint, cx: number, cz: number, hx: number, hz: number) {
  const minX = cx - hx
  const maxX = cx + hx
  const minZ = cz - hz
  const maxZ = cz + hz
  const dx = b.x - a.x
  const dz = b.z - a.z
  let tMin = 0
  let tMax = 1

  if (Math.abs(dx) < 1e-9) {
    if (a.x <= minX || a.x >= maxX) return false
  } else {
    const t1 = (minX - a.x) / dx
    const t2 = (maxX - a.x) / dx
    tMin = Math.max(tMin, Math.min(t1, t2))
    tMax = Math.min(tMax, Math.max(t1, t2))
    if (tMin >= tMax) return false
  }

  if (Math.abs(dz) < 1e-9) {
    if (a.z <= minZ || a.z >= maxZ) return false
  } else {
    const t1 = (minZ - a.z) / dz
    const t2 = (maxZ - a.z) / dz
    tMin = Math.max(tMin, Math.min(t1, t2))
    tMax = Math.min(tMax, Math.max(t1, t2))
    if (tMin >= tMax) return false
  }

  return tMin < tMax
}

export function isSegmentClear(a: WorldPoint, b: WorldPoint, clearance = 0) {
  return !places.some(place => segmentHitsBox(a, b, place.x, place.z, obstacleMargin.x + clearance, obstacleMargin.z + clearance))
}

export function planWalkPath(from: WorldPoint, to: WorldPoint, clearance = 0): WorldPoint[] {
  if (!isMoveable(to.x, to.z, clearance)) return []
  if (isSegmentClear(from, to, clearance)) return [to]

  const nodes: WorldPoint[] = [from]
  for (const place of places) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = { x: place.x + sx * (cornerOffset.x + clearance), z: place.z + sz * (cornerOffset.z + clearance) }
        if (isMoveable(corner.x, corner.z, clearance)) nodes.push(corner)
      }
    }
  }
  const goalIndex = nodes.length
  nodes.push(to)

  const distances = new Array<number>(nodes.length).fill(Infinity)
  const previous = new Array<number>(nodes.length).fill(-1)
  const visited = new Array<boolean>(nodes.length).fill(false)
  distances[0] = 0

  for (let step = 0; step < nodes.length; step++) {
    let current = -1
    for (let i = 0; i < nodes.length; i++) {
      if (!visited[i] && (current === -1 || distances[i] < distances[current])) current = i
    }
    if (current === -1 || distances[current] === Infinity || current === goalIndex) break
    visited[current] = true
    for (let next = 0; next < nodes.length; next++) {
      if (visited[next] || !isSegmentClear(nodes[current], nodes[next], clearance)) continue
      const cost = distances[current] + Math.hypot(nodes[next].x - nodes[current].x, nodes[next].z - nodes[current].z)
      if (cost < distances[next]) {
        distances[next] = cost
        previous[next] = current
      }
    }
  }

  if (previous[goalIndex] === -1) return [to]
  const path: WorldPoint[] = []
  for (let cursor = goalIndex; cursor > 0; cursor = previous[cursor]) path.push(nodes[cursor])
  return path.reverse()
}
