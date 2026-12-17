import { gardenBedZ, gardenEntrance, orchardEntrance } from './garden'
import { fences, fencePostWidth, fishingSpot, lake, places, tractorHome, tractorReach } from './places'

export type WorldPoint = { x: number; z: number }
export type AvatarPose = { x: number; z: number; heading: number; path?: readonly WorldPoint[]; driving?: boolean }

export const worldBounds = { minX: -25, maxX: 31, minZ: -16, maxZ: 26 } as const
export const tractorClearance = 0.58
const walkerRadius = 0.27
const cornerMargin = 0.18
const fencePadding = fencePostWidth / 2 + walkerRadius
const obstacles = [
  ...places.map(({ x, z }) => ({ x, z, halfX: 2.1, halfZ: 1.24 })),
  ...fences.map(({ x, z, endX, endZ }) => ({
    x: (x + endX) / 2,
    z: (z + endZ) / 2,
    halfX: (endX - x) / 2 + fencePadding,
    halfZ: (endZ - z) / 2 + fencePadding,
  })),
]

export function isInWorld(x: number, z: number) {
  return x > worldBounds.minX && x < worldBounds.maxX && z > worldBounds.minZ && z < worldBounds.maxZ
}

export function isMoveable(x: number, z: number, clearance = 0) {
  const point = { x, z }
  return isSegmentClear(point, point, clearance)
}

export function canReachTractor(player: WorldPoint, tractor: WorldPoint) {
  return Math.hypot(player.x - tractor.x, player.z - tractor.z) <= tractorReach && isSegmentClear(player, tractor)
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
  'shape-builder': 'top',
  'kart-racing': 'top',
  'pattern-play': 'bottom',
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
    { id: 'lake', name: 'Danau', symbol: '🎣', color: 'lake', x: lake.x, z: lake.z, target: fishingSpot, labelSide: 'top' as const },
  ].map(loc => ({ ...loc, pos: toMinimapPercent(loc.x, loc.z) })),
]

export const minimapRoads = [
  'M -17 0.05 Q -12 1.4 -7.6 1.55 Q -4 2.7 0.8 1.75 Q 6.55 2.8 13.7 4.65 L 18.5 5.6',
  'M 0.5 -2.65 L 0.8 2.05 L -0.3 6.7 L 2.4 11.9 Q 2.7 20 6.5 24',
  'M -10.65 1.4 Q -8.35 -5.2 -2.65 -8.2 Q 2.95 -8.75 6.6 -7.3 L 11.9 -4.25',
  'M -0.24 6.95 L 3.5 7.13 L 8.9 6.98 Q 11.5 7.1 11.5 10.2 L 11.4 22.5 Q 12 23.8 15 23.8 L 23 23.8 Q 25 23.8 25 21 L 25 12 Q 25 8 20 8 Q 18.5 7 18 5.6',
  'M 11.4 17.25 L 24.8 17.25',
  'M 0.65 9.1 Q -1.5 12.4 -6.5 14.6',
  'M -6.5 14.6 Q -10 15.3 -12.3 17.2 Q -14.3 18.45 -16.4 17.75',
  'M 19.0 5.8 L 19.0 4.4',
  'M -17.4 0.2 L -18.8 1.8',
  'M 2.55 19.5 Q 0.65 20.03 -1.05 19.55',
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
  return [a, b].every(({ x, z }) => isInWorld(x - clearance, z - clearance) && isInWorld(x + clearance, z + clearance)) &&
    !obstacles.some(({ x, z, halfX, halfZ }) => segmentHitsBox(a, b, x, z, halfX + clearance, halfZ + clearance)) &&
    !segmentHitsLake(a, b, clearance)
}

function segmentHitsLake(a: WorldPoint, b: WorldPoint, clearance: number) {
  // In ellipse coordinates the closest point on the segment can be tested against a unit circle.
  const radiusX = lake.radiusX + walkerRadius + clearance
  const radiusZ = lake.radiusZ + walkerRadius + clearance
  const x = (a.x - lake.x) / radiusX
  const z = (a.z - lake.z) / radiusZ
  const dx = (b.x - a.x) / radiusX
  const dz = (b.z - a.z) / radiusZ
  const lengthSquared = dx * dx + dz * dz
  const t = lengthSquared ? Math.min(1, Math.max(0, -(x * dx + z * dz) / lengthSquared)) : 0
  return (x + t * dx) ** 2 + (z + t * dz) ** 2 < 1
}

export function planWalkPath(from: WorldPoint, to: WorldPoint, clearance = 0): WorldPoint[] {
  if (!isMoveable(to.x, to.z, clearance)) return []
  if (isSegmentClear(from, to, clearance)) return [to]

  const nodes: WorldPoint[] = [from]
  for (const { x, z, halfX, halfZ } of obstacles) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = { x: x + sx * (halfX + cornerMargin + clearance), z: z + sz * (halfZ + cornerMargin + clearance) }
        if (isMoveable(corner.x, corner.z, clearance)) nodes.push(corner)
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4
    nodes.push({
      x: lake.x + Math.cos(angle) * (lake.radiusX + walkerRadius + clearance) * 1.14,
      z: lake.z + Math.sin(angle) * (lake.radiusZ + walkerRadius + clearance) * 1.14,
    })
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

  if (previous[goalIndex] === -1) return []
  const path: WorldPoint[] = []
  for (let cursor = goalIndex; cursor > 0; cursor = previous[cursor]) path.push(nodes[cursor])
  return path.reverse()
}
