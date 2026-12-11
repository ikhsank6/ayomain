import { GameSdk } from '@platform/game-sdk'
import { Narrator, indexVoiceClips } from '@platform/game-kit/narrator'
import { evaluate, generateRound, names, numbers, scoreRun } from './counting'
import { MarketScene } from './market-scene'
import './market.css'

const levels = 5
const voiceClips = indexVoiceClips(import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?inline', import: 'default' }))
const standalone = import.meta.env.DEV && window.parent === window
const game = document.querySelector<HTMLElement>('#game')!
const splash = document.querySelector<HTMLElement>('#splash')!
const startGame = document.querySelector<HTMLButtonElement>('#start-game')!
const stage = document.querySelector<HTMLElement>('#market')!
const actions = document.querySelector<HTMLElement>('#fruit-actions')!
const hud = document.querySelector<HTMLElement>('#market-hud')!
const order = document.querySelector<HTMLElement>('#order')!
const amount = document.querySelector<HTMLElement>('#amount')!
const basketCount = document.querySelector<HTMLElement>('#basket-count')!
const fruitName = document.querySelector<HTMLElement>('#fruit-name')!
const progress = document.querySelector<HTMLElement>('#progress')!
const replay = document.querySelector<HTMLButtonElement>('#replay')!
const delivery = document.querySelector<HTMLElement>('#delivery')!
const overlay = document.querySelector<HTMLElement>('#overlay')!
const message = document.querySelector<HTMLElement>('#message')!
const detail = document.querySelector<HTMLElement>('#detail')!
const recovery = document.querySelector<HTMLButtonElement>('#recover')!
const announcement = document.querySelector<HTMLElement>('#announcement')!

for (const type of ['gesturestart', 'gesturechange'] as const) {
  document.addEventListener(type, event => event.preventDefault(), { passive: false })
}
document.addEventListener('touchmove', event => { if (event.touches.length > 1) event.preventDefault() }, { passive: false })
document.addEventListener('wheel', event => { if (event.ctrlKey) event.preventDefault() }, { passive: false })

function showOverlay(title: string, explanation = '', action?: { label: string; run: () => void }) {
  message.textContent = title
  detail.textContent = explanation
  detail.hidden = !explanation
  recovery.hidden = !action
  recovery.textContent = action?.label ?? ''
  recovery.onclick = action?.run ?? null
  overlay.hidden = false
  if (action) recovery.focus({ preventScroll: true })
}

async function launch() {
  showOverlay('Membuka lapak…')
  let sdk: GameSdk
  try {
    sdk = await GameSdk.init({
      gameId: 'counting-fruits',
      allowStandalone: standalone,
    })
  } catch {
    showOverlay('Lapak belum bisa dibuka', 'Periksa koneksi, lalu buka lapak lagi.', {
      label: 'Coba lagi', run: () => void launch(),
    })
    return
  }
  openMarket(sdk)
}

function openMarket(sdk: GameSdk) {
  let scene: MarketScene
  try {
    scene = new MarketScene(stage)
  } catch {
    showOverlay('Grafis 3D belum tersedia', 'Coba buka lapak dengan browser yang mendukung WebGL 2.', {
      label: 'Coba lagi', run: () => openMarket(sdk),
    })
    return
  }

  const narrator = new Narrator(voiceClips)
  narrator.setMuted(sdk.muted)
  let audio: AudioContext | undefined
  let level = 1
  let firstTry = 0
  let hints = 0
  let overfilled = false
  let hinted = false
  let started = false
  let paused = false
  let ready = false
  let complete = false
  let keyboard = false
  let round: ReturnType<typeof generateRound>
  let basket: number[] = []
  let buttons: HTMLButtonElement[] = []
  let wait: number | undefined

  const sayOrder = () => narrator.say(`order-${round.target}-${round.fruit}`)

  function tone(frequency: number, at = 0, volume = 0.038) {
    if (!audio || audio.state !== 'running' || sdk.muted) return
    const now = audio.currentTime + at
    const oscillator = audio.createOscillator()
    oscillator.type = 'sine'
    oscillator.frequency.value = frequency
    const gain = audio.createGain()
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.016)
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

  function updateProgress() {
    const finished = ready ? level : level - 1
    progress.setAttribute('aria-valuenow', String(finished))
    progress.replaceChildren(...Array.from({ length: levels }, (_, index) => {
      const mark = document.createElement('span')
      if (index < finished) mark.className = 'sent'
      return mark
    }))
  }

  function newOrder() {
    round = generateRound(level, Math.random)
    basket = []
    overfilled = false
    hinted = false
    ready = false
    delivery.hidden = true
    order.classList.remove('delivered')
    amount.textContent = String(round.target)
    fruitName.textContent = names[round.fruit]
    announcement.textContent = `Pesanan baru: ${numbers[round.target]} ${names[round.fruit]}.`
    updateProgress()
    buttons = Array.from({ length: round.boardCount }, (_, id) => {
      const fruit = document.createElement('button')
      fruit.type = 'button'
      fruit.className = 'fruit'
      fruit.addEventListener('click', event => move(id, event))
      return fruit
    })
    actions.replaceChildren(...buttons)
    updateButtons()
    scene.order(round.fruit, round.target, buttons)
    if (keyboard) buttons[0]?.focus({ preventScroll: true })
    sdk.levelStarted(level)
    sayOrder()
    schedule()
  }

  function updateButtons() {
    basketCount.textContent = `Keranjang ${basket.length} dari ${round.target}`
    basketCount.classList.toggle('is-full', basket.length === round.target)
    basketCount.classList.toggle('is-over', basket.length > round.target)
    for (const [id, button] of buttons.entries()) {
      const position = basket.indexOf(id)
      button.disabled = paused || ready || complete
      button.classList.toggle('in-basket', position >= 0)
      button.classList.toggle('overfilled', position >= round.target)
      button.setAttribute('aria-label', `${position >= 0 ? 'Kembalikan' : 'Ambil'} ${names[round.fruit]} ${id + 1}`)
    }
  }

  function move(id: number, event: MouseEvent) {
    if (paused || ready || complete) return
    unlockAudio()
    keyboard = event.detail === 0
    const index = basket.indexOf(id)
    if (index === -1) basket.push(id)
    else basket.splice(index, 1)
    if (basket.length > round.target) overfilled = true
    scene.fill(basket)
    updateButtons()
    tone(index === -1 ? 349 + 28 * Math.min(basket.length, 6) : 262)
    announcement.textContent = basket.length > round.target
      ? `Keranjang berisi ${basket.length}. Kembalikan ${basket.length - round.target} buah.`
      : `Keranjang berisi ${basket.length} dari ${round.target} ${names[round.fruit]}.`
    if (keyboard) {
      const next = basket.length > round.target
        ? buttons[basket[round.target]]
        : basket.length < round.target
          ? buttons.find((_, candidate) => !basket.includes(candidate))
          : buttons[id]
      next?.focus({ preventScroll: true })
    }
    schedule()
  }

  function schedule() {
    clearTimeout(wait)
    if (paused || complete) return
    if (ready) wait = window.setTimeout(advance, sdk.muted ? 1220 : 2_350)
    else if (evaluate(round.target, basket.length) === 'correct') wait = window.setTimeout(sendOrder, 860)
    else wait = window.setTimeout(guide, level === 1 && basket.length === 0 ? 2800 : 4700)
  }

  function guide() {
    const result = evaluate(round.target, basket.length)
    if (result === 'correct') return
    scene.guide()
    if (hinted) return
    hinted = true
    hints++
    sdk.hintUsed()
    narrator.say(result === 'more' ? 'hint-more' : 'hint-less')
  }

  function sendOrder() {
    ready = true
    if (!overfilled) firstTry++
    sdk.levelCompleted(level)
    delivery.hidden = false
    order.classList.add('delivered')
    scene.deliver()
    updateProgress()
    updateButtons()
    const confirmation = `Pas! ${numbers[round.target]} ${names[round.fruit]}.`
    announcement.textContent = confirmation
    tone(523, 0, 0.044)
    tone(659, 0.095, 0.041)
    tone(784, 0.19, 0.033)
    narrator.say(`delivered-${round.target}-${round.fruit}`)
    if (keyboard) replay.focus({ preventScroll: true })
    schedule()
  }

  function advance() {
    if (level < levels) {
      level++
      newOrder()
    } else finish()
  }

  function finish() {
    complete = true
    narrator.stop()
    replay.disabled = true
    delivery.hidden = true
    stage.inert = true
    showOverlay('Semua pesanan siap!', 'Menyimpan hasil bermain…')
    sdk.complete({
      score: scoreRun(level, hints),
      accuracy: firstTry / level,
      completedLevels: level,
    })
    if (standalone) showOverlay('Semua pesanan siap!', '', { label: 'Main lagi', run: () => location.reload() })
  }

  function togglePause(value: boolean, showMessage = true) {
    if (!started || complete) return
    const changed = paused !== value
    paused = value
    scene.setPaused(value)
    stage.inert = value
    replay.disabled = value
    if (value) {
      narrator.stop()
      if (audio?.state === 'running') void audio.suspend().catch(() => {})
      if (changed) sdk.paused()
      if (showMessage) showOverlay('Istirahat sebentar')
      else overlay.hidden = true
    } else {
      if (changed) sdk.resumed()
      overlay.hidden = true
    }
    updateButtons()
    schedule()
  }

  replay.addEventListener('click', () => { unlockAudio(); sdk.instructionReplayed(); sayOrder() })
  sdk.on('pause', showOverlay => togglePause(true, showOverlay))
  sdk.on('resume', () => togglePause(false))
  sdk.on('mute', muted => {
    narrator.setMuted(Boolean(muted))
    if (muted && audio?.state === 'running') void audio.suspend().catch(() => {})
  })
  window.addEventListener('pagehide', event => {
    if (event.persisted) return
    clearTimeout(wait)
    scene.dispose()
    narrator.stop()
    if (audio && audio.state !== 'closed') void audio.close().catch(() => {})
  })

  overlay.hidden = true
  splash.hidden = false
  startGame.addEventListener('click', event => {
    unlockAudio()
    started = true
    keyboard = event.detail === 0
    void sdk.start()
    splash.hidden = true
    hud.hidden = false
    progress.hidden = false
    stage.inert = false
    game.classList.add('is-playing')
    newOrder()
  }, { once: true })
}

void launch()
