import { describe, expect, test } from 'vitest'
import { isGameToPortal, isPortalToGame, PROTOCOL } from './index'

describe('game bridge messages', () => {
  test('validates the protocol and message-specific fields', () => {
    expect(isGameToPortal({ protocol: PROTOCOL, type: 'sdk:ready', gameId: 'fruits', sdkVersion: '1.0.0' })).toBe(true)
    expect(isGameToPortal({ protocol: PROTOCOL, type: 'sdk:completed', summary: { score: 500, completedLevels: 5, stars: 3 } })).toBe(true)
    expect(isGameToPortal({ protocol: PROTOCOL, type: 'sdk:completed', summary: { score: 500, completedLevels: 5, stars: 600 } })).toBe(false)
    expect(isGameToPortal({ protocol: PROTOCOL, type: 'sdk:completed', summary: { score: 10, stars: 3 } })).toBe(false)
    expect(isGameToPortal({ protocol: PROTOCOL, type: 'sdk:progress', event: 'unknown' })).toBe(false)
    expect(isGameToPortal({ protocol: 'another-version', type: 'sdk:exit-request' })).toBe(false)
    expect(isGameToPortal(null)).toBe(false)
    expect(isPortalToGame({ protocol: PROTOCOL, type: 'portal:mute', muted: true })).toBe(true)
    expect(isPortalToGame({ protocol: PROTOCOL, type: 'portal:mute', muted: 'no' })).toBe(false)
    expect(isPortalToGame({ protocol: PROTOCOL, type: 'portal:pause' })).toBe(true)
    expect(isPortalToGame({ protocol: PROTOCOL, type: 'portal:pause', showOverlay: false })).toBe(true)
    expect(isPortalToGame({ protocol: PROTOCOL, type: 'portal:pause', showOverlay: 'no' })).toBe(false)
  })
})
