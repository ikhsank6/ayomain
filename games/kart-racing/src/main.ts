import { GameSdk } from '@platform/game-sdk'
import { indexVoiceClips, Narrator } from '@platform/game-kit/narrator'
import { KART_PALETTES } from './models'
import { createRaceEngine, type Powerup } from './race'
import './race.css'

for (const type of ['gesturestart', 'gesturechange'] as const) {
  document.addEventListener(type, event => event.preventDefault(), { passive: false })
}
document.addEventListener('touchmove', event => { if (event.touches.length > 1) event.preventDefault() }, { passive: false })
document.addEventListener('wheel', event => { if (event.ctrlKey) event.preventDefault() }, { passive: false })

const stage = document.querySelector<HTMLElement>('#stage')!
const hud = document.querySelector<HTMLElement>('#hud')!
const controls = document.querySelector<HTMLElement>('#controls')!
const splash = document.querySelector<HTMLElement>('#splash')!
const startBtn = document.querySelector<HTMLButtonElement>('#start')!
const overlay = document.querySelector<HTMLElement>('#overlay')!
const overlayTitle = document.querySelector<HTMLElement>('#overlay-title')!
const overlayText = document.querySelector<HTMLElement>('#overlay-text')!
const overlayBtn = document.querySelector<HTMLButtonElement>('#overlay-btn')!

const rankEl = document.querySelector<HTMLElement>('#rank')!
const lapEl = document.querySelector<HTMLElement>('#lap')!
const starsEl = document.querySelector<HTMLElement>('#stars')!
const racerBadge = document.querySelector<HTMLElement>('#racer-badge')!
const racerPicker = document.querySelector<HTMLElement>('#racer-picker')!
const dashGauge = document.querySelector<HTMLElement>('#dash-gauge')!
const speedNum = document.querySelector<HTMLElement>('#speed-num')!
const speedFill = document.querySelector<HTMLElement>('#speed-fill')!
const driftFill = document.querySelector<HTMLElement>('#drift-fill')!
const itemBox = document.querySelector<HTMLButtonElement>('#item-box')!
const itemIcon = document.querySelector<HTMLElement>('#item-icon')!
const countdownEl = document.querySelector<HTMLElement>('#countdown')!
const bannerEl = document.querySelector<HTMLElement>('#banner')!
const minimapTrack = document.querySelector<SVGPolylineElement>('#minimap-track')!
const minimapDots = document.querySelector<SVGGElement>('#minimap-dots')!

const btnLeft = document.querySelector<HTMLButtonElement>('#btn-left')!
const btnRight = document.querySelector<HTMLButtonElement>('#btn-right')!
const btnDrift = document.querySelector<HTMLButtonElement>('#btn-drift')!
const btnItem = document.querySelector<HTMLButtonElement>('#btn-item')!

const ITEM_ICONS: Record<Powerup, string> = { rocket: '🚀', shield: '🛡️', banana: '🍌' }

function showOverlay(title: string, text = '', action?: { label: string; run: () => void }) {
  overlayTitle.textContent = title
  overlayText.textContent = text
  overlayText.hidden = !text
  overlayBtn.hidden = !action
  overlayBtn.textContent = action?.label ?? ''
  overlayBtn.onclick = action?.run ?? null
  overlay.hidden = false
}

async function boot() {
  showOverlay('Menyiapkan lintasan…')
  let sdk: GameSdk
  try {
    sdk = await GameSdk.init({ gameId: 'kart-racing', allowStandalone: import.meta.env.DEV })
  } catch {
    showOverlay('Balapan belum bisa dibuka', 'Periksa koneksi, lalu coba lagi.', { label: 'Coba lagi', run: () => void boot() })
    return
  }

  const narrator = new Narrator(indexVoiceClips(import.meta.glob<string>('./voice/*.mp3', { eager: true, query: '?inline', import: 'default' })))
  narrator.setMuted(sdk.muted)
  let audio: AudioContext | undefined
  let paused = false
  let finished = false

  function unlockAudio() {
    if (sdk.muted || !window.AudioContext) return
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  }

  function tone(freq: number, duration = 0.14) {
    if (!audio || audio.state !== 'running' || sdk.muted) return
    const now = audio.currentTime
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration)
    osc.connect(gain).connect(audio.destination)
    osc.start(now)
    osc.stop(now + duration + 0.02)
  }

  let engine: ReturnType<typeof createRaceEngine>
  try {
    engine = createRaceEngine(stage, {
      onTone: tone,
      onVoice(_text, clip) { narrator.say(clip) },
      onLapDone(lap) {
        sdk.levelCompleted(lap)
        if (lap < 3) sdk.levelStarted(lap + 1)
      },
      onFinish(result) {
        finished = true
        controls.hidden = true
        dashGauge.hidden = true
        sdk.complete({ score: result.score, accuracy: result.accuracy, completedLevels: 3 })
        if (import.meta.env.DEV && window.parent === window) {
          showOverlay(`Juara ${result.rank}!`, `Skor ${result.score} · ⭐ ${result.stars}`, { label: 'Balap lagi', run: () => location.reload() })
        }
      },
      onHud(snap) {
        rankEl.textContent = `${snap.rank}/${snap.totalKarts}`
        lapEl.textContent = `${snap.lap}/${snap.totalLaps}`
        starsEl.textContent = String(snap.stars)
        speedNum.textContent = String(Math.round(snap.speedRatio * 95))
        speedFill.style.width = `${Math.round(snap.speedRatio * 100)}%`
        driftFill.style.width = `${Math.round(snap.driftCharge * 100)}%`
        driftFill.classList.toggle('ready', snap.driftCharge >= 0.7)
        countdownEl.hidden = !snap.countdown
        countdownEl.textContent = snap.countdown
        bannerEl.hidden = !snap.banner
        bannerEl.textContent = snap.banner

        if (snap.item) {
          itemBox.hidden = false
          itemIcon.textContent = ITEM_ICONS[snap.item]
          btnItem.disabled = false
          btnItem.textContent = ITEM_ICONS[snap.item]
        } else {
          itemBox.hidden = true
          btnItem.disabled = true
          btnItem.textContent = '🎁'
        }

        minimapDots.replaceChildren(...snap.dots.map(dot => {
          const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
          circle.setAttribute('cx', dot.x.toFixed(1))
          circle.setAttribute('cy', dot.y.toFixed(1))
          circle.setAttribute('r', dot.isPlayer ? '5.2' : '3.8')
          circle.setAttribute('fill', dot.color)
          circle.setAttribute('stroke', '#fff8e5')
          circle.setAttribute('stroke-width', dot.isPlayer ? '1.6' : '1')
          return circle
        }))
      },
    })
  } catch {
    showOverlay('Grafis 3D belum tersedia', 'Coba buka dengan browser yang mendukung WebGL 2.', { label: 'Coba lagi', run: () => void boot() })
    return
  }

  let selectedIndex = 0
  function updateRacerBadge(index: number) {
    const palette = KART_PALETTES[index]
    racerBadge.textContent = palette.emoji
    racerBadge.style.background = `#${palette.body.toString(16).padStart(6, '0')}`
  }
  updateRacerBadge(0)

  racerPicker.replaceChildren(...KART_PALETTES.map((palette, index) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = index === 0 ? 'racer-card active' : 'racer-card'
    btn.setAttribute('role', 'radio')
    btn.setAttribute('aria-checked', index === 0 ? 'true' : 'false')
    const avatar = document.createElement('span')
    avatar.className = 'racer-avatar'
    avatar.style.background = `#${palette.body.toString(16).padStart(6, '0')}`
    avatar.textContent = palette.emoji
    const name = document.createElement('span')
    name.className = 'racer-name'
    name.textContent = palette.label
    btn.append(avatar, name)
    btn.addEventListener('click', () => {
      unlockAudio()
      selectedIndex = index
      engine.setRacer(index)
      updateRacerBadge(index)
      Array.from(racerPicker.children).forEach((el, idx) => {
        el.classList.toggle('active', idx === selectedIndex)
        el.setAttribute('aria-checked', idx === selectedIndex ? 'true' : 'false')
      })
      tone(520 + index * 60, 0.08)
    })
    return btn
  }))

  minimapTrack.setAttribute('points', engine.circuitSvgPoints)
  overlay.hidden = true
  splash.hidden = false

  function bindHoldButton(btn: HTMLButtonElement, key: 'left' | 'right' | 'drift') {
    const down = (event: PointerEvent) => {
      event.preventDefault()
      unlockAudio()
      btn.classList.add('pressed')
      engine.setInput(key, true)
    }
    const up = () => {
      btn.classList.remove('pressed')
      engine.setInput(key, false)
    }
    btn.addEventListener('pointerdown', down)
    btn.addEventListener('pointerup', up)
    btn.addEventListener('pointercancel', up)
    btn.addEventListener('pointerleave', up)
  }
  bindHoldButton(btnLeft, 'left')
  bindHoldButton(btnRight, 'right')
  bindHoldButton(btnDrift, 'drift')

  for (const trigger of [btnItem, itemBox]) {
    trigger.addEventListener('click', () => { unlockAudio(); engine.useItem() })
  }

  function setKey(code: string, down: boolean) {
    if (code === 'ArrowLeft' || code === 'KeyA') engine.setInput('left', down)
    else if (code === 'ArrowRight' || code === 'KeyD') engine.setInput('right', down)
    else if (code === 'ArrowUp' || code === 'KeyW') engine.setInput('gas', down)
    else if (code === 'ArrowDown' || code === 'KeyS') engine.setInput('brake', down)
    else if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') engine.setInput('drift', down)
    else if (down && (code === 'Enter' || code === 'KeyE')) engine.useItem()
  }

  window.addEventListener('keydown', event => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault()
    if (!event.repeat) setKey(event.code, true)
  })
  window.addEventListener('keyup', event => setKey(event.code, false))
  window.addEventListener('blur', () => {
    for (const k of ['left', 'right', 'gas', 'brake', 'drift'] as const) engine.setInput(k, false)
  })

  sdk.on('mute', muted => {
    narrator.setMuted(Boolean(muted))
    if (muted && audio?.state === 'running') void audio.suspend().catch(() => {})
  })
  sdk.on('pause', show => {
    if (finished) return
    if (!paused) sdk.paused()
    paused = true
    engine.setPaused(true)
    narrator.stop()
    if (show !== false) showOverlay('Istirahat sebentar')
    else overlay.hidden = true
  })
  sdk.on('resume', () => {
    if (!paused || finished) return
    paused = false
    engine.setPaused(false)
    overlay.hidden = true
    sdk.resumed()
  })
  window.addEventListener('pagehide', event => {
    if (event.persisted) return
    engine.dispose()
    narrator.stop()
    if (audio && audio.state !== 'closed') void audio.close().catch(() => {})
  })

  startBtn.addEventListener('click', () => {
    unlockAudio()
    splash.hidden = true
    hud.hidden = false
    dashGauge.hidden = false
    controls.hidden = false
    void sdk.start()
    sdk.levelStarted(1)
    engine.startRace()
  }, { once: true })
}

void boot()
