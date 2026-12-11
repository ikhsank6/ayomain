import { afterEach, expect, test, vi } from 'vitest'
import { createSession, pausableDelay } from './session'

afterEach(() => { vi.useRealTimers() })

test('two misses reach the first hint and spoil first-try accuracy', () => {
  const session = createSession({ levels: 1 })
  expect(session.miss()).toBe(0)
  expect(session.miss()).toBe(1)
  expect(session.correct()).toBe(true)
  expect(session.result().accuracy).toBe(0)
})

test('a solved round is only counted once and ignores later misses', () => {
  const session = createSession({ levels: 6 })
  expect(session.correct()).toBe(true)
  expect(session.correct()).toBe(false)
  expect(session.miss()).toBe(0)
  expect(session.result()).toMatchObject({ completedLevels: 1, accuracy: 1 })
})

test('six clean rounds score full marks and cannot run past the last one', () => {
  const session = createSession({ levels: 6 })
  expect(session.next()).toBe(false)
  for (let level = 1; level <= 6; level++) {
    expect(session.level).toBe(level)
    session.correct()
    expect(session.next()).toBe(level < 6)
  }
  expect(session.streak).toBe(6)
  expect(session.result()).toEqual({ score: 600, accuracy: 1, completedLevels: 6 })
})

test('a paused delay waits for resume', () => {
  vi.useFakeTimers()
  const run = vi.fn()
  const delay = pausableDelay(run, 1000)
  vi.advanceTimersByTime(500)
  delay.pause()
  vi.advanceTimersByTime(5000)
  expect(run).not.toHaveBeenCalled()
  delay.resume()
  delay.resume()
  vi.advanceTimersByTime(499)
  expect(run).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(run).toHaveBeenCalledTimes(1)
  delay.resume()
  vi.advanceTimersByTime(5000)
  expect(run).toHaveBeenCalledTimes(1)
})
