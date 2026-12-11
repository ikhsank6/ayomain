import { isPortalToGame, PROTOCOL, type GameEventType, type GameToPortal } from '@platform/shared-types'

export interface GameSdkOptions { gameId: string; handshakeTimeoutMs?: number; allowStandalone?: boolean }
export interface CompleteResult { score: number; accuracy?: number; completedLevels: number }
export class HandshakeTimeoutError extends Error {}
type Control = 'pause' | 'resume' | 'mute'
type ControlListener = (setting?: boolean) => void
type Reporter = GameToPortal extends infer Message ? Message extends GameToPortal ? Omit<Message, 'protocol'> : never : never

export class GameSdk {
  private listeners = new Map<Control, Set<ControlListener>>()
  private started = false
  private completed = false
  private mutedNow = false

  private constructor(private origin: string | null) {
    if (origin) window.addEventListener('message', this.control)
  }

  get muted() { return this.mutedNow }

  static init(options: GameSdkOptions): Promise<GameSdk> {
    if (window.parent === window && options.allowStandalone) return Promise.resolve(new GameSdk(null))

    const origin = location.origin
    return new Promise((resolve, reject) => {
      const listener = (event: MessageEvent) => {
        if (event.source !== window.parent || event.origin !== origin || !isPortalToGame(event.data) || event.data.type !== 'portal:init') return
        clearTimeout(timeout)
        clearInterval(announce)
        window.removeEventListener('message', listener)
        resolve(new GameSdk(origin))
      }
      const announceReady = () => {
        window.parent.postMessage({ protocol: PROTOCOL, type: 'sdk:ready', gameId: options.gameId, sdkVersion: '1.0.0' }, origin)
      }
      const timeout = window.setTimeout(() => {
        clearInterval(announce)
        window.removeEventListener('message', listener)
        reject(new HandshakeTimeoutError('Portal did not initialize the game'))
      }, options.handshakeTimeoutMs ?? 10000)
      window.addEventListener('message', listener)
      const announce = window.setInterval(announceReady, 400)
      announceReady()
    })
  }

  on(event: Control, callback: ControlListener): () => void {
    const listeners = this.listeners.get(event) ?? new Set<ControlListener>()
    listeners.add(callback)
    this.listeners.set(event, listeners)
    return () => { listeners.delete(callback) }
  }

  start() {
    if (this.started) return
    this.started = true
    this.event('game_started')
  }
  levelStarted(level: number) { this.event('level_started', level) }
  levelCompleted(level: number) { this.event('level_completed', level) }
  hintUsed() { this.event('hint_used') }
  instructionReplayed() { this.event('instruction_replayed') }
  paused() { this.event('game_paused') }
  resumed() { this.event('game_resumed') }
  exit() { this.report({ type: 'sdk:exit-request' }) }
  error(code: string) {
    this.event('game_error')
    this.report({ type: 'sdk:error', code })
  }

  complete(result: CompleteResult) {
    if (!this.started || this.completed) return
    this.completed = true
    this.report({ type: 'sdk:completed', summary: { ...result, stars: (result.accuracy ?? 1) < 0.5 ? 2 : 3 } })
  }

  private event(type: GameEventType, level?: number) {
    if (!this.started || this.completed) return
    this.report({ type: 'sdk:progress', event: type, level })
  }

  private report(message: Reporter) {
    if (this.origin) window.parent.postMessage({ protocol: PROTOCOL, ...message }, this.origin)
  }

  private control = (event: MessageEvent) => {
    if (event.origin !== this.origin || event.source !== window.parent || !isPortalToGame(event.data)) return
    const message = event.data
    if (message.type === 'portal:init') return
    const control = message.type.slice(7) as Control
    const setting = message.type === 'portal:mute' ? message.muted
      : message.type === 'portal:pause' ? message.showOverlay : undefined
    if (message.type === 'portal:mute') this.mutedNow = message.muted
    this.listeners.get(control)?.forEach(listener => listener(setting))
  }
}
