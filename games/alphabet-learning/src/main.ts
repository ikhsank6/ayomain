import { GameSdk } from '@platform/game-sdk'
import { Narrator } from '@platform/game-kit/narrator'
import { createSession, pausableDelay } from '@platform/game-kit/session'
import { buildRound } from './letters'
import './station.css'

const levels = 6
const splash = document.querySelector<HTMLElement>('#splash')!
const start = document.querySelector<HTMLButtonElement>('#start')!
const setupMessage = document.querySelector<HTMLElement>('#setup-message')!
const yard = document.querySelector<HTMLElement>('#yard')!
const prompt = document.querySelector<HTMLElement>('#prompt')!
const crates = document.querySelector<HTMLElement>('#crates')!
const target = document.querySelector<HTMLElement>('#target')!
const feedback = document.querySelector<HTMLElement>('#feedback')!
const wagons = document.querySelector<HTMLOListElement>('#wagons')!
const progress = document.querySelector<HTMLProgressElement>('#progress')!
const pause = document.querySelector<HTMLElement>('#pause')!
const listen = document.querySelector<HTMLButtonElement>('#listen')!

async function connect() {
  start.disabled = true
  setupMessage.textContent = 'Menyiapkan kereta…'
  try {
    const sdk = await GameSdk.init({ gameId: 'alphabet-learning', allowStandalone: import.meta.env.DEV })
    start.textContent = 'Mulai bermain'
    start.onclick = () => play(sdk)
    setupMessage.textContent = ''
  } catch {
    setupMessage.textContent = 'Kereta belum bisa dibuka.'
    start.textContent = 'Coba lagi'
    start.onclick = () => { void connect() }
  } finally { start.disabled = false }
}

function sendToWagon(source: HTMLElement, destination: HTMLElement, cargo: string) {
  const from = source.getBoundingClientRect()
  const to = destination.getBoundingClientRect()
  const x = to.left + (to.width - from.width) / 2 - from.left
  const y = to.top + (to.height - from.height) / 2 - from.top
  const parcel = document.createElement('span')
  parcel.className = 'parcel'
  parcel.setAttribute('aria-hidden', 'true')
  parcel.textContent = cargo
  Object.assign(parcel.style, {
    left: from.left + 'px',
    top: from.top + 'px',
    width: from.width + 'px',
    height: from.height + 'px',
  })
  document.body.append(parcel)
  const animation = parcel.animate([
    { transform: 'translate(0, 0) scale(1)' },
    { transform: `translate(${x * .48}px, ${y * .35 - 26}px) scale(.78)`, offset: .55 },
    { transform: `translate(${x}px, ${y}px) scale(.4)`, opacity: 0 },
  ], { duration: 480, easing: 'ease-out' })
  animation.finished.then(() => parcel.remove(), () => parcel.remove())
}

function play(sdk: GameSdk) {
  const session = createSession({ levels })
  const narrator = new Narrator()
  const used = new Set<string>()
  let round: ReturnType<typeof buildRound>
  let locked = false
  let paused = false
  let finished = false
  let misses = 0
  let instruction = ''
  let dragged: string | undefined
  let delay: ReturnType<typeof pausableDelay> | undefined
  let moveFocus = false
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')

  const cars = Array.from({ length: levels }, () => {
    const car = document.createElement('li')
    car.setAttribute('aria-label', 'Gerbong kosong')
    wagons.append(car)
    return car
  })

  function say(text: string) { void narrator.say(text, text) }

  function nextRound() {
    round = buildRound(session.level, Math.random, used)
    used.add(round.letter)
    locked = false
    misses = 0
    prompt.textContent = 'Isi gerbong ' + round.letter
    target.textContent = round.letter
    target.classList.remove('loaded')
    feedback.textContent = session.level === 1 ? 'Ketuk peti dengan huruf yang sama.' : ''
    instruction = 'Cari huruf ' + round.letter + '.'
    cars[session.level - 1].classList.add('current')
    crates.replaceChildren()
    for (const letter of round.options) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'crate'
      button.textContent = letter
      button.dataset.letter = letter
      button.draggable = true
      button.onclick = event => { moveFocus = event.detail === 0; choose(letter) }
      button.addEventListener('dragstart', event => {
        if (locked || paused || !event.dataTransfer) { event.preventDefault(); return }
        dragged = letter
        event.dataTransfer.setData('text/plain', letter)
        event.dataTransfer.effectAllowed = 'move'
      })
      button.addEventListener('dragend', () => { dragged = undefined; target.classList.remove('drop-ready') })
      crates.append(button)
    }
    if (moveFocus) crates.querySelector('button')?.focus()
    sdk.levelStarted(session.level)
    say(instruction)
  }

  function choose(letter: string) {
    if (locked || paused) return
    const button = crates.querySelector<HTMLButtonElement>('[data-letter="' + letter + '"]')
    if (!button || button.disabled) return
    if (letter !== round.letter) {
      session.miss()
      misses++
      if (misses === Math.min(2, round.options.length - 1)) sdk.hintUsed()
      button.classList.add('tried')
      button.disabled = true
      if (misses >= 2 || round.options.length === 2) {
        crates.querySelector('[data-letter="' + round.letter + '"]')?.classList.add('hint')
        feedback.textContent = 'Cari huruf yang sama dengan tanda di gerbong.'
      } else feedback.textContent = 'Gerbong ini mencari huruf ' + round.letter + '.'
      if (moveFocus) crates.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus()
      say(feedback.textContent)
      return
    }

    locked = true
    session.correct()
    sdk.levelCompleted(session.level)
    progress.value = session.level
    const car = cars[session.level - 1]
    const { word, imageKey } = round.example
    if (motion.matches) sendToWagon(button, car, imageKey)
    car.classList.remove('current')
    car.classList.add('full')
    car.textContent = imageKey
    car.setAttribute('aria-label', round.letter + ' untuk ' + word)
    target.textContent = imageKey
    target.classList.add('loaded')
    for (const crate of crates.querySelectorAll('button')) crate.disabled = true
    instruction = round.letter + ' untuk ' + word + '.'
    feedback.textContent = instruction
    say(instruction)
    delay = pausableDelay(() => {
      if (session.next()) { nextRound(); return }
      prompt.textContent = 'Kereta siap berangkat!'
      target.textContent = '🚂'
      yard.classList.add('departing')
      delay = pausableDelay(finish, motion.matches ? 650 : 0)
    }, session.level === levels ? 2300 : 1800)
  }

  function finish() {
    finished = true
    sdk.complete(session.result())
    if (window.parent === window) {
      const replay = document.createElement('button')
      replay.className = 'primary'
      replay.textContent = 'Main lagi'
      replay.onclick = () => location.reload()
      crates.replaceChildren(replay)
    }
  }

  target.addEventListener('dragover', event => {
    if (!dragged || locked || paused) return
    event.preventDefault()
    target.classList.add('drop-ready')
  })
  target.addEventListener('dragleave', () => target.classList.remove('drop-ready'))
  target.addEventListener('drop', event => {
    event.preventDefault()
    target.classList.remove('drop-ready')
    if (dragged && event.dataTransfer?.getData('text/plain') === dragged) {
      moveFocus = false
      choose(dragged)
    }
    dragged = undefined
  })

  listen.onclick = () => {
    sdk.instructionReplayed()
    say(instruction)
  }

  sdk.on('mute', muted => narrator.setMuted(Boolean(muted)))
  sdk.on('pause', showOverlay => {
    if (finished) return
    if (!paused) sdk.paused()
    paused = true
    yard.classList.add('is-paused')
    narrator.stop()
    delay?.pause()
    crates.inert = true
    listen.disabled = true
    pause.hidden = showOverlay === false
  })
  sdk.on('resume', () => {
    if (!paused || finished) return
    paused = false
    yard.classList.remove('is-paused')
    crates.inert = false
    listen.disabled = false
    pause.hidden = true
    sdk.resumed()
    delay?.resume()
  })

  window.addEventListener('pagehide', event => {
    if (event.persisted) return
    delay?.cancel()
    narrator.stop()
  })

  narrator.setMuted(sdk.muted)
  progress.max = levels
  progress.value = 0
  splash.hidden = true
  yard.hidden = false
  sdk.start()
  moveFocus = true
  nextRound()
}

void connect()
