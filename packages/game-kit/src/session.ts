export type HintLevel = 0 | 1 | 2

/** Round bookkeeping shared by the games: hints after 2 and 4 misses, score and first-try accuracy. */
export function createSession({ levels }: { levels: number }) {
  let level = 1
  let wrong = 0
  let hints = 0
  let firstTry = 0
  let streak = 0
  let solved = false

  return {
    get level() { return level },
    get streak() { return streak },
    miss(): HintLevel {
      if (solved) return 0
      wrong++
      const hint: HintLevel = wrong >= 4 ? 2 : wrong >= 2 ? 1 : 0
      if (hint) hints++
      return hint
    },
    correct(): boolean {
      if (solved) return false
      solved = true
      if (wrong) streak = 0
      else { firstTry++; streak++ }
      return true
    },
    next(): boolean {
      if (!solved || level >= levels) return false
      level++
      wrong = 0
      solved = false
      return true
    },
    result() {
      const done = solved ? level : level - 1
      return {
        score: Math.max(done * 50, done * 100 - hints * 10),
        accuracy: done ? firstTry / done : 0,
        completedLevels: done,
      }
    },
  }
}

/** A timeout that stops counting while the game is paused. */
export function pausableDelay(run: () => void, ms: number) {
  let remaining = ms
  let started = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let done = false

  function resume() {
    if (done || timer !== undefined) return
    started = Date.now()
    timer = setTimeout(() => { done = true; run() }, remaining)
  }
  function pause() {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
    remaining -= Date.now() - started
  }
  function cancel() {
    pause()
    done = true
  }

  resume()
  return { pause, resume, cancel }
}
