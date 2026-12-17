import { expect, test } from 'vitest'
import {
  fromMinimapPercent, isMoveable, isSegmentClear, minimapLocations, planWalkPath, toMinimapPercent, tractorClearance, worldBounds,
} from './minimap'
import { fences, fishingSpot, isNearFishingSpot, lake } from './places'

test('projects world coordinates to minimap percentages and back', () => {
  const midpoint = fromMinimapPercent(0.5, 0.5)
  const center = toMinimapPercent(midpoint.x, midpoint.z)
  expect(center.x).toBeCloseTo(50, 1)
  expect(center.y).toBeCloseTo(50, 1)

  const roundTrip = fromMinimapPercent(0.25, 0.75)
  expect(roundTrip.x).toBeCloseTo(worldBounds.minX + (worldBounds.maxX - worldBounds.minX) * 0.25, 4)
  expect(roundTrip.z).toBeCloseTo(worldBounds.minZ + (worldBounds.maxZ - worldBounds.minZ) * 0.75, 4)

  const clamped = toMinimapPercent(-999, 999)
  expect(clamped).toEqual({ x: 4, y: 95 })
})

test('every minimap location has a walkable destination entrance', () => {
  expect(minimapLocations.map(loc => loc.name)).toEqual(expect.arrayContaining([
    'Lapak Buah',
    'Peternakan',
    'Stasiun Huruf',
    'Taman Hijaiyah',
    'Bengkel Balok',
    'Sirkuit Kart',
    'Kebun',
    'Traktor',
    'Kebun Sawit',
    'Danau',
  ]))
  for (const loc of minimapLocations) {
    expect(isMoveable(loc.target.x, loc.target.z)).toBe(true)
  }
})

test('every fence stops direct movement and paths use the orchard and farm openings', () => {
  for (const { x, z, endX, endZ, axis } of fences) {
    const center = { x: (x + endX) / 2, z: (z + endZ) / 2 }
    const dx = axis === 'z' ? 1.15 : 0
    const dz = axis === 'x' ? 1.15 : 0
    const from = { x: center.x - dx, z: center.z - dz }
    const to = { x: center.x + dx, z: center.z + dz }
    expect(isMoveable(center.x, center.z)).toBe(false)
    expect(isSegmentClear(from, to)).toBe(false)
    expect(isSegmentClear(from, to, tractorClearance)).toBe(false)
    expect(planWalkPath(from, center)).toEqual([])
  }
  expect(isSegmentClear({ x: 0.5, z: -2.25 }, { x: 0.5, z: -3.4 })).toBe(true)
  for (const clearance of [0, tractorClearance]) {
    const from = { x: 16, z: 9.6 }
    const to = { x: 16, z: 13.3 }
    const route = planWalkPath(from, to, clearance)
    expect(route.length).toBeGreaterThan(1)
    expect(route.at(-1)).toEqual(to)
    for (const [index, point] of route.entries()) {
      expect(isSegmentClear(route[index - 1] ?? from, point, clearance)).toBe(true)
    }
  }
})

test('the lake blocks water crossings while the fishing spot is reachable from its far side', () => {
  const northBank = { x: lake.x, z: lake.z - lake.radiusZ - 1 }
  expect(isMoveable(lake.x, lake.z)).toBe(false)
  expect(isNearFishingSpot(fishingSpot.x, fishingSpot.z)).toBe(true)
  expect(isNearFishingSpot(northBank.x, northBank.z)).toBe(false)
  for (const clearance of [0, tractorClearance]) {
    expect(isSegmentClear(northBank, fishingSpot, clearance)).toBe(false)
    const route = planWalkPath(northBank, fishingSpot, clearance)
    expect(route.length).toBeGreaterThan(1)
    expect(route.at(-1)).toEqual(fishingSpot)
    for (const [index, point] of route.entries()) {
      expect(isSegmentClear(route[index - 1] ?? northBank, point, clearance)).toBe(true)
    }
  }
})

test('the tractor can reach the expanded road and needs more clearance around buildings', () => {
  const destination = { x: 25, z: 23 }
  const path = planWalkPath({ x: 10.75, z: 11.3 }, destination, tractorClearance)
  expect(path.at(-1)).toEqual(destination)
  expect(isMoveable(destination.x, destination.z, tractorClearance)).toBe(true)
  expect(isMoveable(worldBounds.maxX - 0.1, destination.z, tractorClearance)).toBe(false)
  expect(isMoveable(2.3, -4.9)).toBe(true)
  expect(isMoveable(2.3, -4.9, tractorClearance)).toBe(false)
})

test('plans direct or obstacle-free paths around buildings', () => {
  const direct = planWalkPath({ x: -0.55, z: 4.6 }, { x: 2.52, z: 7.14 })
  expect(direct).toEqual([{ x: 2.52, z: 7.14 }])

  const behindBarn = { x: 0, z: -8 }
  const toGarden = { x: 2.52, z: 7.14 }
  expect(isSegmentClear(behindBarn, toGarden)).toBe(false)

  const detour = planWalkPath(behindBarn, toGarden)
  expect(detour.length).toBeGreaterThan(1)
  expect(detour.at(-1)).toEqual(toGarden)
  let previous = behindBarn
  for (const waypoint of detour) {
    expect(isMoveable(waypoint.x, waypoint.z)).toBe(true)
    expect(isSegmentClear(previous, waypoint)).toBe(true)
    previous = waypoint
  }
})
