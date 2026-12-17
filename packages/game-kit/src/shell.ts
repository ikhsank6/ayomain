import { GameSdk } from '@platform/game-sdk'
import { Narrator } from './narrator'
import { createSession, pausableDelay, type HintLevel } from './session'
import { createStage, type Stage } from './stage'
import './shell.css'

export interface ShellContext {
  stage: Stage
  actions: HTMLElement
  readonly level: number
  readonly streak: number
  /** True while paused or once the round is solved. */
  readonly locked: boolean
  setPrompt(title: string, detail?: string): void
  /** Narrates the task and remembers it for the replay button. */
  instruct(text: string, clip: string): void
  say(text: string, clip: string): void
  /** Runs on touch-down for pointers and on activation for the keyboard. */
  press(button: HTMLButtonElement, run: () => void): void
  /** Counts the round and moves on after the celebration. False if it was already solved. */
  solved(celebrationMs: number): boolean
  missed(): HintLevel
}
export interface ShellGame {
  round(context: ShellContext): void
  finale(context: ShellContext): void
}
export interface ShellOptions {
  id: string
  title: string
  instruction: string
  levels: number
  allowStandalone: boolean
  voiceClips: Readonly<Record<string, string>>
  speechLanguage?: string
  build(context: ShellContext): ShellGame
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}

export async function launchShell(options: ShellOptions): Promise<void> {
  for (const type of ['gesturestart', 'gesturechange'] as const) {
    document.addEventListener(type, event => event.preventDefault(), { passive: false })
  }
  document.addEventListener('touchmove', event => { if (event.touches.length > 1) event.preventDefault() }, { passive: false })
  document.addEventListener('wheel', event => { if (event.ctrlKey) event.preventDefault() }, { passive: false })

  const root = document.querySelector<HTMLElement>('#game')!
  document.title = options.title

  const splash = element('section', 'splash')
  const splashCopy = element('div', 'splash-copy')
  const start = element('button', 'start-game', 'Mulai')
  start.type = 'button'
  splashCopy.append(element('h1', '', options.title), element('p', '', options.instruction), start)
  splash.append(splashCopy)

  const board = element('div', 'board')
  const words = element('div')
  const prompt = element('h2')
  const detail = element('p')
  words.append(prompt, detail)
  const replay = element('button', 'replay')
  replay.type = 'button'
  replay.setAttribute('aria-label', 'Ulangi instruksi')
  const speaker = element('span', 'speaker-icon')
  speaker.setAttribute('aria-hidden', 'true')
  replay.append(speaker)
  const done = element('button', 'primary finale', 'Selesai')
  done.type = 'button'
  done.hidden = true
  board.append(words, replay, done)

  const progress = element('div', 'progress')
  progress.setAttribute('role', 'progressbar')
  progress.setAttribute('aria-label', 'Ronde selesai')
  progress.setAttribute('aria-valuemin', '0')
  progress.setAttribute('aria-valuemax', String(options.levels))

  const host = element('div', 'stage')
  const actions = element('div', 'actions')
  host.append(actions)
  host.inert = true

  const overlay = element('section', 'overlay')
  const heading = element('h1')
  const explanation = element('p')
  const recover = element('button', 'primary')
  recover.type = 'button'
  overlay.append(heading, explanation, recover)

  const announcement = element('p', 'screen-reader')
  announcement.setAttribute('role', 'status')

  splash.hidden = board.hidden = progress.hidden = true
  root.replaceChildren(splash, board, host, progress, overlay, announcement)

  function showOverlay(title: string, text = '', action?: { label: string; run: () => void }) {
    heading.textContent = title
    explanation.textContent = text
    explanation.hidden = !text
    recover.hidden = !action
    recover.textContent = action?.label ?? ''
    recover.onclick = action?.run ?? null
    overlay.hidden = false
    if (action) recover.focus({ preventScroll: true })
  }

  async function connect(): Promise<void> {
    showOverlay('Menyiapkan permainan…')
    let sdk: GameSdk
    try {
      sdk = await GameSdk.init({ gameId: options.id, allowStandalone: options.allowStandalone })
    } catch {
      showOverlay('Permainan belum bisa dibuka', 'Periksa koneksi, lalu coba lagi.', { label: 'Coba lagi', run: () => void connect() })
      return
    }
    open(sdk)
  }

  function open(sdk: GameSdk) {
    let stage: Stage
    try {
      stage = createStage(host)
    } catch {
      showOverlay('Grafis 3D belum tersedia', 'Coba buka dengan browser yang mendukung WebGL 2.', { label: 'Coba lagi', run: () => open(sdk) })
      return
    }

    const session = createSession({ levels: options.levels })
    const narrator = new Narrator(options.voiceClips, options.speechLanguage)
    narrator.setMuted(sdk.muted)
    let audio: AudioContext | undefined
    let paused = false
    let started = false
    let solved = false
    let ended = false
    let keyboard = false
    let task: { text: string; clip: string } | undefined
    let delay: ReturnType<typeof pausableDelay> | undefined

    function tone(frequency: number, at = 0) {
      if (!audio || audio.state !== 'running' || sdk.muted) return
      const now = audio.currentTime + at
      const oscillator = audio.createOscillator()
      oscillator.frequency.value = frequency
      const gain = audio.createGain()
      gain.gain.setValueAtTime(0.001, now)
      gain.gain.exponentialRampToValueAtTime(0.04, now + 0.016)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19)
      oscillator.connect(gain).connect(audio.destination)
      oscillator.start(now)
      oscillator.stop(now + 0.21)
    }
    function unlockAudio() {
      if (sdk.muted || !window.AudioContext) return
      audio ??= new AudioContext()
      if (audio.state === 'suspended') void audio.resume().catch(() => {})
    }
    const say = (text: string, clip: string) => {
      announcement.textContent = text
      narrator.say(clip, text)
    }

    function updateProgress() {
      const done = solved ? session.level : session.level - 1
      progress.setAttribute('aria-valuenow', String(done))
      progress.replaceChildren(...Array.from({ length: options.levels }, (_, index) => element('span', index < done ? 'done' : '')))
    }

    const context: ShellContext = {
      stage,
      actions,
      get level() { return session.level },
      get streak() { return session.streak },
      get locked() { return paused || solved || ended },
      setPrompt(title, text = '') {
        prompt.textContent = title
        detail.textContent = text
        detail.hidden = !text
      },
      instruct(text, clip) {
        task = { text, clip }
        say(text, clip)
      },
      say,
      press(button, run) {
        button.addEventListener('pointerdown', event => {
          if (event.button !== 0 || button.disabled) return
          unlockAudio()
          keyboard = false
          run()
        })
        button.addEventListener('click', event => {
          if (event.detail !== 0) return
          unlockAudio()
          keyboard = true
          run()
        })
      },
      solved(celebrationMs) {
        if (!session.correct()) return false
        solved = true
        sdk.levelCompleted(session.level)
        updateProgress()
        tone(523)
        tone(659, 0.095)
        tone(784, 0.19)
        if (keyboard) replay.focus({ preventScroll: true })
        delay = pausableDelay(advance, celebrationMs)
        if (paused) delay.pause()
        return true
      },
      missed() {
        const hint = session.miss()
        if (hint) sdk.hintUsed()
        tone(262)
        return hint
      },
    }
    const game = options.build(context)

    function startRound() {
      solved = false
      stage.clear()
      actions.replaceChildren()
      updateProgress()
      sdk.levelStarted(session.level)
      game.round(context)
      if (keyboard) actions.querySelector('button')?.focus({ preventScroll: true })
    }

    function advance() {
      if (session.next()) return startRound()
      ended = true
      replay.hidden = true
      done.hidden = false
      stage.clear()
      actions.replaceChildren()
      game.finale(context)
      if (keyboard) actions.querySelector('button')?.focus({ preventScroll: true })
    }

    function finish() {
      if (paused || done.disabled) return
      done.disabled = true
      narrator.stop()
      host.inert = true
      showOverlay('Permainan selesai!', 'Menyimpan hasil permainan…')
      sdk.complete(session.result())
      if (options.allowStandalone && window.parent === window) showOverlay('Permainan selesai!', '', { label: 'Main lagi', run: () => location.reload() })
    }

    function togglePause(value: boolean, showMessage = true) {
      if (!started) return
      const changed = paused !== value
      paused = value
      stage.setPaused(value)
      host.inert = value
      replay.disabled = value || ended
      done.disabled = value
      if (value) {
        delay?.pause()
        narrator.stop()
        if (audio?.state === 'running') void audio.suspend().catch(() => {})
        if (changed) sdk.paused()
        if (showMessage) showOverlay('Istirahat sebentar')
        else overlay.hidden = true
      } else {
        delay?.resume()
        if (audio?.state === 'suspended' && !sdk.muted) void audio.resume().catch(() => {})
        if (changed) sdk.resumed()
        overlay.hidden = true
      }
    }

    done.addEventListener('click', finish)
    replay.addEventListener('click', () => {
      if (!task) return
      unlockAudio()
      sdk.instructionReplayed()
      say(task.text, task.clip)
    })
    sdk.on('pause', message => togglePause(true, message))
    sdk.on('resume', () => togglePause(false))
    sdk.on('mute', muted => {
      narrator.setMuted(Boolean(muted))
      if (muted && audio?.state === 'running') void audio.suspend().catch(() => {})
    })
    window.addEventListener('pagehide', event => {
      if (event.persisted) return
      delay?.cancel()
      stage.dispose()
      narrator.stop()
      if (audio && audio.state !== 'closed') void audio.close().catch(() => {})
    })

    overlay.hidden = true
    splash.hidden = false
    start.addEventListener('click', event => {
      unlockAudio()
      started = true
      keyboard = event.detail === 0
      void sdk.start()
      splash.hidden = true
      board.hidden = progress.hidden = false
      host.inert = false
      root.classList.add('is-playing')
      startRound()
    }, { once: true })
  }

  await connect()
}
