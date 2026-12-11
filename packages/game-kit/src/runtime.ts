import Phaser from 'phaser'
import { GameSdk } from '@platform/game-sdk'
import { createGameConfig, HintLadder, Narrator } from './index'
import './style.css'

interface Choice { id: string; symbol: string; label: string; good: boolean }
export interface Round {
  prompt: string
  symbol: string
  silhouette?: boolean
  choices: Choice[]
  count?: { target: number; label: string }
  example?: string
}
export interface GameDefinition {
  id: string; title: string; theme: string; levels: number; symbol: string; instruction: string
  round: (level: number, streak: number) => Round
  voiceClips?: Readonly<Record<string, string>>
  score?: (levels: number, hints: number) => number
}
interface LaunchOptions { allowStandalone: boolean }

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.className = className
  node.textContent = text
  return node
}
function button(text: string, run: () => void, className = 'action'): HTMLButtonElement {
  const node = element('button', className, text)
  node.addEventListener('click', run)
  return node
}

class PlayScene extends Phaser.Scene {
  private art?: Phaser.GameObjects.Graphics
  private confetti?: Phaser.GameObjects.Graphics
  private startedAt = -1000

  create() {
    this.art = this.add.graphics()
    this.confetti = this.add.graphics()
    this.drawBackdrop()
    this.scale.on('resize', this.drawBackdrop, this)
    this.game.events.on('round-cleared', () => { this.startedAt = this.time.now })
  }

  update() {
    if (!this.confetti) return
    this.confetti.clear()
    const t = (this.time.now - this.startedAt) / 800
    if (t > 1) return
    const { width, height } = this.scale
    for (let i = 0; i < 32; i++) {
      const angle = i * Math.PI / 16
      this.confetti.fillStyle([0xf6a53a, 0x7dc683, 0xab92e7, 0xf9d35e][i % 4], 1 - t)
      this.confetti.fillCircle(width / 2 + Math.cos(angle) * (50 + t * width * 0.47), height / 2 + Math.sin(angle) * (80 + t * height * 0.42), 4 + i % 4)
    }
  }

  private drawBackdrop() {
    const { width, height } = this.scale
    this.art?.clear()
    for (let i = 0; i < 34; i++) {
      this.art?.fillStyle(0xffffff, 0.4)
      this.art?.fillCircle(((i * 173 + 15) % 997) / 997 * width, ((i * 193 + 20) % 853) / 853 * height, 2 + i % 5)
    }
  }
}

export async function launchGame(definition: GameDefinition, options: LaunchOptions): Promise<void> {
  document.body.dataset.theme = definition.theme
  document.title = definition.title
  const root = document.querySelector<HTMLElement>('#game-ui')!
  root.replaceChildren(element('h1', '', 'Menyiapkan permainan…'))
  root.setAttribute('aria-busy', 'true')
  let sdk: GameSdk
  try {
    sdk = await GameSdk.init({ gameId: definition.id, ...options })
  } catch {
    root.removeAttribute('aria-busy')
    root.replaceChildren(element('h1', '', 'Permainan belum bisa dibuka'), button('Coba lagi', () => void launchGame(definition, options)))
    return
  }
  root.removeAttribute('aria-busy')
  const phaser = new Phaser.Game(createGameConfig({ width: 800, height: 560, scenes: [PlayScene] }))
  const narrator = new Narrator(definition.voiceClips)
  const ladder = new HintLadder({ thresholds: [2, 4] })
  let level = 0
  let firstTry = 0
  let hints = 0
  let wrong = 0
  let streak = 0
  let paused = false
  let finished = false
  let round: Round
  let selected = new Set<string>()
  let feedback = ''
  let guided = false
  let waitingNext = false

  const read = (text: string) => narrator.say(text)

  function nextRound() {
    level++
    wrong = 0
    feedback = ''
    selected = new Set()
    guided = false
    waitingNext = false
    ladder.reset()
    round = definition.round(level, streak)
    sdk.levelStarted(level)
    draw()
    read(round.prompt)
  }

  function miss(message: string) {
    wrong++
    const hint = ladder.recordWrong()
    if (hint) {
      hints++
      sdk.hintUsed()
    }
    guided = hint === 2
    feedback = message
    draw()
    read(hint ? message : 'Coba lagi, ya!')
  }

  function correct() {
    if (!wrong) {
      firstTry++
      streak++
    } else {
      streak = 0
    }
    sdk.levelCompleted(level)
    waitingNext = true
    feedback = round.example ?? 'Hebat! Kamu berhasil!'
    phaser.events.emit('round-cleared')
    draw()
    read(feedback)
  }

  function finish() {
    finished = true
    const score = definition.score?.(level, hints) ?? Math.max(level * 50, level * 100 - hints * 10)
    const accuracy = firstTry / level
    root.replaceChildren(element('div', 'illustration', '⭐'), element('h1', '', 'Permainan selesai!'), element('p', 'feedback', 'Menyimpan hasil permainan…'))
    sdk.complete({ score, accuracy, completedLevels: level })
    if (options.allowStandalone && window.parent === window) {
      root.replaceChildren(element('div', 'illustration', '⭐'), element('h1', '', 'Permainan selesai!'), button('Main lagi', () => location.reload()))
    }
  }

  function draw() {
    if (finished) return
    if (paused) {
      root.replaceChildren(element('div', 'illustration', '⏸'), element('h1', '', 'Istirahat sebentar'))
      return
    }
    const hud = element('div', 'hud')
    const replay = button('🔊 Ulangi instruksi', () => {
      sdk.instructionReplayed()
      read(round.prompt)
    }, 'quiet')
    const progress = element('progress')
    progress.max = definition.levels
    progress.value = waitingNext ? level : level - 1
    progress.setAttribute('aria-label', `Ronde ${level} dari ${definition.levels}`)
    hud.append(progress, element('span', 'step', `${level} / ${definition.levels}`), replay)

    const options = element('div', 'choices')
    for (const choice of round.choices) {
      const picked = selected.has(choice.id)
      const action = button(choice.symbol, () => {
        if (round.count) {
          if (picked) selected.delete(choice.id)
          else selected.add(choice.id)
          draw()
          const replacement = Array.from(root.querySelectorAll<HTMLButtonElement>('.choice')).find(node => node.dataset.choice === choice.id)
          replacement?.focus({ preventScroll: true })
        } else if (choice.good) correct()
        else miss('Perhatikan gambarnya. Coba pilih lagi!')
      }, 'choice')
      action.dataset.choice = choice.id
      action.setAttribute('aria-label', choice.label)
      action.disabled = waitingNext
      if (round.count) action.setAttribute('aria-pressed', String(picked))
      if (guided && choice.good) action.classList.add('hinted')
      options.append(action)
    }

    const figure = element('div', `illustration${round.silhouette ? ' silhouette' : ''}`, round.symbol)
    figure.setAttribute('aria-hidden', 'true')
    const status = element('p', 'feedback', feedback)
    status.setAttribute('role', 'status')
    root.replaceChildren(hud, element('h1', '', round.prompt), figure, options, status)
    if (waitingNext) {
      root.append(button(level < definition.levels ? 'Lanjut' : 'Lihat hasil', level < definition.levels ? nextRound : finish))
    } else if (round.count) {
      const basket = element('div', 'basket', `🧺 ${selected.size} / ${round.count.target}`)
      basket.setAttribute('aria-label', `Keranjang berisi ${selected.size} ${round.count.label}`)
      root.append(basket, button('Periksa', () => {
        if (selected.size === round.count!.target) correct()
        else miss(selected.size < round.count!.target ? 'Tambah satu per satu, yuk!' : 'Ketuk lagi buah yang dipilih untuk mengeluarkannya.')
      }))
    }
  }

  function startScreen() {
    if (paused) {
      root.replaceChildren(element('h1', '', 'Istirahat sebentar'))
      return
    }
    root.replaceChildren(
      element('div', 'illustration splash', definition.symbol),
      element('h1', '', definition.title),
      element('p', 'intro', definition.instruction),
      button('Mulai', () => { void sdk.start(); nextRound() }),
    )
  }

  sdk.on('pause', () => { paused = true; narrator.stop(); sdk.paused(); if (level) draw(); else startScreen() })
  sdk.on('resume', () => { paused = false; sdk.resumed(); if (level) draw(); else startScreen() })
  sdk.on('mute', muted => { narrator.setMuted(Boolean(muted)) })
  startScreen()
}
