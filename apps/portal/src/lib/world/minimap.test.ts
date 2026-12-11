import { expect, test } from 'vitest'
import {
  fromMinimapPercent, isMoveable, isSegmentClear, minimapLocations, planWalkPath, toMinimapPercent, tractorClearance, worldBounds,
} from './minimap'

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
    'Kebun',
    'Traktor',
    'Kebun Sawit',
  ]))
  for (const loc of minimapLocations) {
    expect(isMoveable(loc.target.x, loc.target.z)).toBe(true)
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
