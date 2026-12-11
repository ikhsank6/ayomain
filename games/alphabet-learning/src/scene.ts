import { Group, Vector3 } from 'three'
import type { ShellContext, ShellGame } from '@platform/game-kit/shell'
import { buildRound } from './letters'
import { cargoDisplay, letterBlock, locomotive, mysteryCrate, railwayTrack, stationLamp, wagon } from './models'

const PITCH = Math.sin(Math.atan(4.4 / 12))
const WAGON_STEP = 1.78
const LOCO_OFFSET = -1.92

/** A point on the ground that appears `up` units above the middle of the screen. */
const ground = (x: number, up: number) => new Vector3(x, 0, -up / PITCH)
const ease = (t: number) => t * t * (3 - 2 * t)

function row(index: number, total: number, spacing: number) {
  return (index - (total - 1) / 2) * spacing
}

interface LoadedWagon {
  letter: string
  word: string
  wagonGroup: Group
  wheels: ReturnType<typeof wagon>['wheels']
  cargo: Group
}

export function stationGame(shell: ShellContext): ShellGame {
  const { stage } = shell
  const yard = new Group()
  const props = new Group()
  const track = railwayTrack(24)
  const secondTrack = railwayTrack(8.4)
  const train = new Group()
  const loco = locomotive()
  const lamp = stationLamp()
  const loaded: LoadedWagon[] = []
  const used = new Set<string>()

  train.add(loco.group)
  loco.group.position.x = LOCO_OFFSET
  secondTrack.visible = false
  yard.add(track, secondTrack, train, lamp, props)
  stage.scene.add(yard)

  let wide = true
  let inFinale = false

  function view() {
    if (inFinale) {
      return wide
        ? { width: 13.8, height: 6.8, center: ground(0, 0.05) }
        : { width: 6.6, height: 9.2, center: ground(0, 0.05) }
    }
    return wide
      ? { width: 9.6, height: 6.4, center: ground(0, 0.05) }
      : { width: 5.2, height: 8.6, center: ground(0, 0.25) }
  }

  function layoutRoundTrain(activeIndex: number) {
    const trackPos = ground(0, wide ? 0.78 : 1.15)
    track.position.copy(trackPos)
    secondTrack.visible = false
    train.position.set((wide ? 0.55 : 0.25) - activeIndex * WAGON_STEP, 0, trackPos.z)
    lamp.visible = wide
    lamp.position.copy(ground(-4.35, 1.55))
  }

  function round() {
    const activeIndex = shell.level - 1
    const current = buildRound(shell.level, Math.random, used)
    used.add(current.letter)

    props.clear()
    const car = wagon(activeIndex)
    const crate = mysteryCrate(current.letter, activeIndex)
    crate.group.position.y = car.deckY
    car.group.add(crate.group)

    const targetX = activeIndex * WAGON_STEP
    const startOffset = 3.6
    car.group.position.set(targetX + startOffset, 0, 0)
    train.add(car.group)

    const choices = current.options.map((letter, index) => {
      const model = letterBlock(letter, index + activeIndex)
      model.rotation.y = (index - (current.options.length - 1) / 2) * -0.14
      props.add(model)
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', letter)
      return { letter, model, button, tried: false }
    })
    shell.actions.append(...choices.map(choice => choice.button))

    const choiceSlot = (index: number) => {
      const spacing = wide ? 2.4 : (choices.length <= 2 ? 2.2 : 1.72)
      const up = wide ? -1.82 : -1.72
      return ground(row(index, choices.length, spacing), up)
    }

    let arrivalDone = false
    stage.arrange(isWide => {
      wide = isWide
      layoutRoundTrain(activeIndex)
      if (arrivalDone) car.group.position.x = targetX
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
        if (choice.letter === current.letter) void reveal(choice)
        else wrong(choice)
      })
    }

    shell.setPrompt(`Pilih huruf ${current.letter}`, shell.level === 1 ? 'Ketuk balok dengan huruf yang sama.' : '')
    shell.instruct(`Cari huruf ${current.letter}.`, `find-${current.letter}`)

    void stage.tween(480, t => {
      const p = ease(t)
      car.group.position.x = targetX + startOffset * (1 - p)
      for (const wheel of car.wheels) wheel.rotation.z = (1 - p) * 7
      const blockScale = Math.max(0.01, p)
      for (const choice of choices) choice.model.scale.setScalar(blockScale)
      if (t === 1) arrivalDone = true
    })

    function wrong(choice: typeof choices[number]) {
      choice.tried = true
      choice.button.disabled = true
      choice.button.classList.add('tried')
      const hint = shell.missed()
      if (hint >= 1 || choices.length === 2) {
        const right = choices.find(item => item.letter === current.letter)
        right?.button.classList.add('hinted')
      }
      if (document.activeElement === choice.button) {
        shell.actions.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
      }
      shell.setPrompt(`Pilih huruf ${current.letter}`, 'Cari huruf yang sama dengan peti di gerbong.')
      shell.say(`Coba lagi, ya. Cari huruf ${current.letter}.`, `retry-${current.letter}`)
      void stage.tween(420, t => {
        choice.model.rotation.z = Math.sin(t * Math.PI * 4) * 0.24 * (1 - t)
        choice.model.scale.setScalar(1 - 0.14 * ease(t))
      })
    }

    async function reveal(winner: typeof choices[number]) {
      if (!shell.solved(2600)) return
      arrivalDone = true
      for (const choice of choices) choice.button.disabled = true
      const { word, imageKey } = current.example
      shell.setPrompt(`${current.letter} untuk ${word}`, 'Peti kejutan terbuka!')
      shell.say(`${word} diawali huruf ${current.letter}.`, `word-${current.letter}`)

      const from = winner.model.position.clone()
      const crateWorld = new Vector3(
        train.position.x + targetX,
        car.deckY + 0.12,
        train.position.z,
      )
      const others = choices.filter(item => item !== winner)

      await stage.tween(480, t => {
        const p = ease(t)
        for (const item of others) item.model.scale.setScalar(Math.max(0.001, 1 - p))
        winner.model.position.lerpVectors(from, crateWorld, p)
        winner.model.position.y += Math.sin(Math.PI * t) * 1.45
        winner.model.scale.setScalar(1 - 0.45 * p)
      })
      props.remove(winner.model)
      for (const item of others) props.remove(item.model)
      shell.actions.replaceChildren()

      const cargo = cargoDisplay(current.letter, word, imageKey)
      cargo.scale.setScalar(0.01)
      crate.cargoMount.add(cargo)
      loaded.push({ letter: current.letter, word, wagonGroup: car.group, wheels: car.wheels, cargo })

      await stage.tween(620, t => {
        const p = ease(t)
        crate.lid.rotation.x = -2.1 * p
        cargo.position.y = 0.28 * p
        cargo.scale.setScalar(Math.max(0.01, p * (1 + 0.12 * Math.sin(Math.PI * t))))
        cargo.rotation.y = (1 - p) * Math.PI * 2
        car.group.position.y = Math.sin(Math.PI * t) * 0.14
      })
    }
  }

  function finale() {
    inFinale = true
    props.clear()
    lamp.visible = false

    const arrangeFinale = () => {
      if (wide) {
        const trackPos = ground(0, 0.1)
        track.position.copy(trackPos)
        secondTrack.visible = false
        train.position.set(-3.55, 0, trackPos.z)
        loco.group.position.set(LOCO_OFFSET, 0, 0)
        loaded.forEach((item, index) => {
          item.wagonGroup.position.set(index * WAGON_STEP, 0, 0)
        })
      } else {
        const topPos = ground(0, 1.3)
        const bottomPos = ground(0, -1.45)
        track.position.copy(topPos)
        secondTrack.visible = true
        secondTrack.position.copy(bottomPos)
        train.position.set(0, 0, 0)
        loco.group.position.set(-1.95, 0, topPos.z)
        loaded.forEach((item, index) => {
          if (index < 3) item.wagonGroup.position.set(-0.08 + index * 1.72, 0, topPos.z)
          else item.wagonGroup.position.set(-1.72 + (index - 3) * 1.72, 0, bottomPos.z)
        })
      }
    }

    stage.arrange(isWide => {
      wide = isWide
      arrangeFinale()
      return view()
    })

    const locoButton = document.createElement('button')
    locoButton.type = 'button'
    locoButton.setAttribute('aria-label', 'Lokomotif kereta')
    shell.actions.append(locoButton)
    stage.bind(locoButton, loco.group)

    const chug = () => void stage.tween(750, t => {
      const wave = Math.sin(t * Math.PI * 2)
      loco.group.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.14
      loco.smoke.position.y = 1.9 + Math.sin(t * Math.PI) * 0.45
      loco.smoke.scale.setScalar(1 + Math.sin(t * Math.PI) * 0.35)
      for (const wheel of loco.wheels) wheel.rotation.z = wave * 0.5
    })

    shell.press(locoButton, () => {
      chug()
      shell.say('Tut tut! Kereta huruf siap berangkat!', 'train')
    })

    for (const item of loaded) {
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', `${item.letter} untuk ${item.word}`)
      shell.actions.append(button)
      stage.bind(button, item.wagonGroup)
      const hop = () => void stage.tween(700, t => {
        item.cargo.position.y = 0.28 + Math.sin(Math.PI * t) * 0.35
        item.cargo.rotation.y = ease(t) * Math.PI * 2
      })
      shell.press(button, () => {
        hop()
        shell.say(`${item.word} diawali huruf ${item.letter}.`, `word-${item.letter}`)
      })
    }

    chug()
    shell.setPrompt('Kereta siap berangkat!', 'Ketuk kereta atau muatan untuk mendengarnya lagi.')
    shell.say('Hore! Kereta huruf siap berangkat!', 'finale')
  }

  return { round, finale }
}
