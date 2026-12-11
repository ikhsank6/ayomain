import { Group, Vector3 } from 'three'
import type { ShellContext, ShellGame } from '@platform/game-kit/shell'
import { buildRound, type HijaiyahLetter } from './hijaiyah'
import { cluePlaque, hijaiyahTile, lanternPedestal, rewardMedallion, starPillar } from './models'

const PITCH = Math.sin(Math.atan(4.4 / 12))

/** A point on the ground that appears `up` units above the middle of the screen. */
const ground = (x: number, up: number) => new Vector3(x, 0, -up / PITCH)
const ease = (t: number) => t * t * (3 - 2 * t)

function row(index: number, total: number, spacing: number) {
  return (index - (total - 1) / 2) * spacing
}

interface SolvedItem {
  letter: HijaiyahLetter
  medallion: Group
  pillarIndex: number
}

export function gardenHijaiyahGame(shell: ShellContext): ShellGame {
  const { stage } = shell
  const courtyard = new Group()
  const props = new Group()
  const pedestal = lanternPedestal()
  const pillars = Array.from({ length: 6 }, () => starPillar())
  const solvedItems: SolvedItem[] = []
  const used = new Set<string>()

  courtyard.add(pedestal.group, props, ...pillars.map(p => p.group))
  stage.scene.add(courtyard)

  let wide = true
  let inFinale = false

  function view() {
    if (inFinale) {
      return wide
        ? { width: 12.2, height: 6.8, center: ground(0, 0.15) }
        : { width: 6.2, height: 9.2, center: ground(0, 0.15) }
    }
    return wide
      ? { width: 9.6, height: 6.8, center: ground(0, 0.05) }
      : { width: 5.2, height: 8.8, center: ground(0, 0.25) }
  }

  function layoutGarden() {
    if (inFinale) {
      pedestal.group.position.copy(ground(0, wide ? 1.55 : 2.15))
      pedestal.group.scale.setScalar(wide ? 0.92 : 0.74)
      pillars.forEach((pillar, index) => {
        if (wide) {
          pillar.group.position.copy(ground(row(index, 6, 1.92), -0.45))
          pillar.group.scale.setScalar(1.05)
        } else {
          const r = Math.floor(index / 3)
          pillar.group.position.copy(ground(row(index % 3, 3, 1.88), r === 0 ? 0.1 : -2.1))
          pillar.group.scale.setScalar(0.95)
        }
      })
      return
    }

    pedestal.group.position.copy(ground(0, wide ? 0.55 : 0.85))
    pedestal.group.scale.setScalar(wide ? 1 : 0.88)
    const wideArc: [number, number][] = [
      [-3.95, 0.68], [-2.6, 1.38], [-1.42, 1.8], [1.42, 1.8], [2.6, 1.38], [3.95, 0.68],
    ]
    const tallArc: [number, number][] = [
      [-2.05, 1.05], [-1.45, 1.72], [-0.78, 2.12], [0.78, 2.12], [1.45, 1.72], [2.05, 1.05],
    ]
    pillars.forEach((pillar, index) => {
      const [x, up] = (wide ? wideArc : tallArc)[index]
      pillar.group.position.copy(ground(x, up))
      pillar.group.scale.setScalar(wide ? 0.9 : 0.72)
    })
  }

  function round() {
    const pillarIndex = shell.level - 1
    const current = buildRound(shell.level, Math.random, used)
    used.add(current.target.id)

    props.clear()
    pedestal.displayMount.clear()

    let revealLevel = 0
    let plaque = cluePlaque(current.target, current.mode, revealLevel)
    pedestal.displayMount.add(plaque)

    const choices = current.options.map((letter, index) => {
      const model = hijaiyahTile(letter, index + pillarIndex)
      props.add(model)
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', `${letter.name} (${letter.glyph})`)
      return { letter, model, button, tried: false }
    })
    shell.actions.append(...choices.map(choice => choice.button))

    const choiceSlot = (index: number) => {
      if (wide) {
        const spacing = choices.length === 4 ? 2.15 : 2.55
        return ground(row(index, choices.length, spacing), -1.95)
      }
      if (choices.length <= 2) return ground(row(index, choices.length, 2.25), -1.55)
      const line = Math.floor(index / 2)
      const inLine = Math.min(2, choices.length - line * 2)
      return ground(row(index % 2, inLine, 2.15), line ? -2.9 : -1.15)
    }

    let arrivalDone = false
    stage.arrange(isWide => {
      wide = isWide
      layoutGarden()
      choices.forEach((choice, index) => {
        choice.model.position.copy(choiceSlot(index))
        if (!arrivalDone) choice.model.scale.setScalar(0.01)
      })
      return view()
    })

    for (const choice of choices) {
      stage.bind(choice.button, choice.model)
      shell.press(choice.button, () => {
        if (shell.locked || choice.tried) return
        if (choice.letter.id === current.target.id) void reveal(choice)
        else wrong(choice)
      })
    }

    const promptTitle = current.mode === 'shadow'
      ? `Tebak bayangan huruf ${current.target.name}`
      : current.mode === 'word'
        ? `Mana huruf untuk ${current.target.word}?`
        : `Pilih huruf ${current.target.name}`
    const promptDetail = current.mode === 'shadow'
      ? 'Perhatikan bentuk lekukan dan titik di lentera.'
      : current.mode === 'word'
        ? `${current.target.emoji} ${current.target.word} artinya ${current.target.meaning}.`
        : shell.level === 1 ? 'Ketuk batu huruf Hijaiyah yang sama.' : ''

    shell.setPrompt(promptTitle, promptDetail)
    shell.instruct(`Cari huruf ${current.target.name}.`, `find-${current.target.id}`)

    void stage.tween(420, t => {
      const p = ease(t)
      const s = Math.max(0.01, p)
      for (const choice of choices) choice.model.scale.setScalar(s)
      plaque.scale.setScalar(s)
      plaque.rotation.y = (1 - p) * 0.45
      if (t === 1) arrivalDone = true
    })

    function wrong(choice: typeof choices[number]) {
      choice.tried = true
      choice.button.disabled = true
      choice.button.classList.add('tried')
      const hint = shell.missed()

      if (current.mode === 'shadow') {
        revealLevel = Math.min(2, revealLevel + 1)
        const nextPlaque = cluePlaque(current.target, 'shadow', revealLevel)
        pedestal.displayMount.clear()
        pedestal.displayMount.add(nextPlaque)
        plaque = nextPlaque
      }

      if (hint >= 1 || choices.length === 2) {
        const right = choices.find(item => item.letter.id === current.target.id)
        right?.button.classList.add('hinted')
      }
      if (document.activeElement === choice.button) {
        shell.actions.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
      }
      shell.setPrompt(promptTitle, `Itu huruf ${choice.letter.name}. Cari huruf ${current.target.name}.`)
      shell.say(`Bukan, itu ${choice.letter.name}.`, `wrong-${choice.letter.id}`)

      void stage.tween(420, t => {
        choice.model.rotation.z = Math.sin(t * Math.PI * 4) * 0.24 * (1 - t)
        choice.model.scale.setScalar(1 - 0.15 * ease(t))
      })
    }

    async function reveal(winner: typeof choices[number]) {
      if (!shell.solved(2600)) return
      arrivalDone = true
      for (const choice of choices) choice.button.disabled = true
      const { name, word, meaning, glyph } = current.target
      shell.setPrompt(`${name} (${glyph}) · ${word}`, `${name} untuk ${word}, artinya ${meaning}.`)
      shell.say(`${name}! ${name} untuk ${word}, ${meaning}.`, `done-${current.target.id}`)

      const from = winner.model.position.clone()
      const pedestalTop = new Vector3(pedestal.group.position.x, 1.15, pedestal.group.position.z)
      const others = choices.filter(item => item !== winner)

      await stage.tween(460, t => {
        const p = ease(t)
        for (const item of others) item.model.scale.setScalar(Math.max(0.001, 1 - p))
        winner.model.position.lerpVectors(from, pedestalTop, p)
        winner.model.position.y += Math.sin(Math.PI * t) * 1.35
        winner.model.scale.setScalar(1 - 0.4 * p)
      })

      props.remove(winner.model)
      for (const item of others) props.remove(item.model)
      shell.actions.replaceChildren()

      const medallion = rewardMedallion(current.target)
      medallion.scale.setScalar(0.01)
      pedestal.displayMount.clear()
      pedestal.displayMount.add(medallion)

      const pillar = pillars[pillarIndex]
      pillar.setLit(true)
      const miniMedallion = medallion.clone()
      miniMedallion.scale.setScalar(0.42)
      miniMedallion.position.set(0, 0, 0)
      pillar.badgeMount.clear()
      pillar.badgeMount.add(miniMedallion)
      solvedItems.push({ letter: current.target, medallion: miniMedallion, pillarIndex })

      await stage.tween(620, t => {
        const p = ease(t)
        medallion.scale.setScalar(Math.max(0.01, p * (1 + 0.12 * Math.sin(Math.PI * t))))
        medallion.rotation.y = (1 - p) * Math.PI * 2
        pillar.star.rotation.z = p * Math.PI * 2
        pillar.group.position.y = Math.sin(Math.PI * t) * 0.22
      })
    }
  }

  function finale() {
    inFinale = true
    props.clear()
    pedestal.displayMount.clear()

    stage.arrange(isWide => {
      wide = isWide
      layoutGarden()
      return view()
    })

    for (const item of solvedItems) {
      const pillar = pillars[item.pillarIndex]
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', `${item.letter.name} (${item.letter.glyph}) untuk ${item.letter.word}`)
      shell.actions.append(button)
      stage.bind(button, pillar.group)

      const celebrate = () => void stage.tween(700, t => {
        pillar.group.position.y = Math.sin(Math.PI * t) * 0.25
        pillar.star.rotation.z = ease(t) * Math.PI * 2
        item.medallion.rotation.y = ease(t) * Math.PI * 2
      })

      shell.press(button, () => {
        celebrate()
        shell.say(`${item.letter.name}! ${item.letter.name} untuk ${item.letter.word}, ${item.letter.meaning}.`, `done-${item.letter.id}`)
      })
      celebrate()
    }

    shell.setPrompt('Semua lentera bintang menyala!', 'Ketuk tiap lentera untuk mendengar huruf dan katanya lagi.')
    shell.say('Hore! Semua lentera bintang sudah menyala!', 'finale')
  }

  return { round, finale }
}
