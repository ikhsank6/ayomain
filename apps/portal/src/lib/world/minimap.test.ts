import { expect, test } from 'vitest'
import {
  fromMinimapPercent, isMoveable, isSegmentClear, minimapLocations, planWalkPath, toMinimapPercent, worldBounds,
} from './minimap'

test('projects world coordinates to minimap percentages and back', () => {
  const center = toMinimapPercent(0, 0.5)
  expect(center.x).toBeCloseTo(50, 1)
  expect(center.y).toBeCloseTo(50, 1)

  const roundTrip = fromMinimapPercent(0.25, 0.75)
  expect(roundTrip.x).toBeCloseTo(worldBounds.minX + (worldBounds.maxX - worldBounds.minX) * 0.25, 4)
  expect(roundTrip.z).toBeCloseTo(worldBounds.minZ + (worldBounds.maxZ - worldBounds.minZ) * 0.75, 4)

  const clamped = toMinimapPercent(-999, 999)
  expect(clamped).toEqual({ x: 4, y: 95 })
})

test('every minimap location has a walkable destination entrance', () => {
  expect(minimapLocations.map(loc => loc.name)).toEqual([
    'Lapak Buah',
    'Peternakan',
    'Stasiun Huruf',
    'Kebun',
  ])
  for (const loc of minimapLocations) {
    expect(isMoveable(loc.target.x, loc.target.z)).toBe(true)
  }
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
