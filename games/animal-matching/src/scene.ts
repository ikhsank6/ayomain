import { Box3, Group, Vector3 } from 'three'
import type { ShellContext, ShellGame } from '@platform/game-kit/shell'
import { clueFor, RIDDLES, type Clue } from './clues'
import { type AnimalId, buildRound, nextDifficulty } from './matching'
import { makeAnimal, silhouette } from './models'
import { haystack, screen } from './props'

const PITCH = Math.sin(Math.atan(4.4 / 12))
const TURN = -0.85
const PEN_SCALE = 0.45
const PEEK: Record<Clue, number> = { peek: 0.44, shadow: 0, riddle: 0.3 }

/** A point on the ground that appears `up` units above the middle of the screen. */
const ground = (x: number, up: number) => new Vector3(x, 0, -up / PITCH)
const ease = (t: number) => t * t * (3 - 2 * t)

function row(index: number, total: number, spacing: number) {
  return (index - (total - 1) / 2) * spacing
}

function actor(id: AnimalId) {
  const model = makeAnimal(id)
  model.rotation.y = TURN
  return model
}

/** Each animal celebrates in its own way. */
function signature(id: AnimalId, model: Group, base: number, t: number) {
  const wave = Math.sin(Math.PI * t)
  if (id === 'kelinci' || id === 'kucing' || id === 'ayam') model.position.y = base + Math.abs(Math.sin(t * Math.PI * 3)) * 0.4
  else if (id === 'bebek' || id === 'anjing') model.rotation.z = Math.sin(t * Math.PI * 6) * 0.18 * wave
  else model.rotation.x = Math.sin(t * Math.PI * 4) * 0.2 * wave
}

export function farmGame(shell: ShellContext): ShellGame {
  const { stage } = shell
  const pen: { id: AnimalId; model: Group }[] = []
  const props = new Group()
  const herd = new Group()
  stage.scene.add(props, herd)
  const found: AnimalId[] = []
  let difficulty: 0 | 1 | 2 = 0
  let wide = true

  const spot = () => ground(0, wide ? -0.2 : 1)
  const front = () => ground(0, wide ? -1.2 : -0.4)
  // Found animals wait by the fence: either side of the hiding place, or in a row below it on tall screens.
  const penSlot = (index: number) => {
    if (!wide) return ground(row(index, 6, 0.72), 0.12)
    const side = index % 2 ? 1 : -1
    return ground(side * (2 + Math.floor(index / 2) * 0.95), -0.35)
  }
  const view = () => wide
    ? { width: 8.8, height: 6.5, center: ground(0, 0.05) }
    : { width: 4.5, height: 8.4, center: ground(0, 0.45) }

  function settle(skip?: Group) {
    pen.forEach(({ model }, index) => {
      if (model === skip) return
      model.position.copy(penSlot(index))
      model.rotation.set(0, TURN, 0)
      model.scale.setScalar(PEN_SCALE)
    })
  }

  function round() {
    if (shell.streak && shell.streak % 3 === 0) difficulty = nextDifficulty(shell.streak, difficulty)
    const { target, options } = buildRound(shell.level, difficulty, Math.random, found)
    const clue = clueFor(shell.level)
    let peek = PEEK[clue]
    let solved = false
    let star: Group | undefined

    props.clear()
    const hidden = actor(target)
    const tall = new Box3().setFromObject(hidden).max.y
    const hay = haystack()
    const cloth = screen()
    // The shadow is the animal pressed almost flat against the cloth.
    const shade = new Group()
    const shadeBody = silhouette(hidden)
    shade.add(shadeBody)
    shade.scale.z = 0.02
    if (clue === 'shadow') props.add(cloth, shade)
    else props.add(hidden, hay)
    // The hay stands in front of the animal, which the downward camera sees as lower.
    const hayHeight = () => Math.max(0.2, (1 - peek) * tall + 0.45)

    const choices = options.map(id => {
      const model = actor(id)
      props.add(model)
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', id)
      return { id, model, button }
    })
    shell.actions.append(...choices.map(choice => choice.button))

    const choiceSlot = (index: number) => {
      if (wide) return ground(row(index, choices.length, 2.1), -2.3)
      if (choices.length < 3) return ground(row(index, choices.length, 2.1), -1.9)
      const line = Math.floor(index / 2)
      const inLine = Math.min(2, choices.length - line * 2)
      return ground(row(index % 2, inLine, 2.15), line ? -3.05 : -1.3)
    }

    stage.arrange(isWide => {
      wide = isWide
      settle(star)
      cloth.position.copy(spot()).z -= 0.15
      shade.position.copy(spot())
      if (!solved) {
        hidden.position.copy(spot())
        hay.position.copy(spot()).z += 1
        hay.scale.y = hayHeight()
      }
      choices.forEach((choice, index) => {
        choice.model.position.copy(choiceSlot(index))
        choice.model.scale.setScalar(solved ? 0.001 : 0.9)
      })
      return view()
    })

    for (const choice of choices) {
      stage.bind(choice.button, choice.model)
      shell.press(choice.button, () => {
        if (shell.locked) return
        if (choice.id === target) reveal()
        else wrong(choice)
      })
    }

    shell.setPrompt('Siapa yang sembunyi?', clue === 'riddle' ? RIDDLES[target].text : '')
    shell.instruct(clue === 'riddle' ? RIDDLES[target].text : 'Siapa yang sembunyi?', clue === 'riddle' ? `riddle-${target}` : 'find')

    function wrong(choice: typeof choices[number]) {
      const hint = shell.missed()
      void stage.tween(520, t => { choice.model.rotation.y = TURN + Math.sin(t * Math.PI * 4) * 0.45 * (1 - t) })
      const before = peek
      peek = Math.min(0.72, peek + 0.14)
      if (clue === 'shadow') {
        const from = shadeBody.rotation.y
        void stage.tween(600, t => { shadeBody.rotation.y = from + ease(t) * 0.5 })
      } else {
        const fromHeight = Math.max(0.2, (1 - before) * tall + 0.45)
        void stage.tween(420, t => { hay.scale.y = fromHeight + (hayHeight() - fromHeight) * ease(t) })
      }
      if (hint === 2) choices.find(item => item.id === target)!.button.classList.add('hinted')
      shell.say(`Bukan, itu ${choice.id}. Coba lagi!`, `retry-${choice.id}`)
    }

    async function reveal() {
      if (!shell.solved(3_700)) return
      solved = true
      found.push(target)
      star = hidden
      pen.push({ id: target, model: hidden })
      shell.actions.replaceChildren()
      props.remove(hidden, cloth, shade)
      herd.add(hidden)
      hidden.position.copy(spot())
      shell.setPrompt(`Betul! Ini ${target}.`, RIDDLES[target].sound)
      shell.say(`Betul! Ini ${target}. ${RIDDLES[target].sound}`, `found-${target}`)
      const heights = choices.map(choice => choice.model.scale.x)
      await stage.tween(550, t => {
        choices.forEach((choice, index) => choice.model.scale.setScalar(Math.max(0.001, heights[index] * (1 - t))))
        hay.scale.y = Math.max(0.15, hayHeight() * (1 - t))
        hidden.position.lerpVectors(spot(), front(), ease(t))
        hidden.position.y = Math.sin(Math.PI * t) * 1.1
        hidden.scale.setScalar(1 + 0.18 * ease(t))
      })
      await stage.tween(1100, t => signature(target, hidden, 0, t))
      const slot = pen.length - 1
      await stage.tween(650, t => {
        hidden.position.lerpVectors(front(), penSlot(slot), ease(t))
        hidden.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.2
        hidden.scale.setScalar(1.18 + (PEN_SCALE - 1.18) * ease(t))
      })
    }
  }

  function finale() {
    props.clear()
    const slot = (index: number) => wide
      ? ground(row(index, pen.length, 1.5), -0.9)
      : ground(row(index % 3, 3, 1.5), index < 3 ? -0.75 : -2.7)

    stage.arrange(isWide => {
      wide = isWide
      pen.forEach(({ model }, index) => {
        model.position.copy(slot(index))
        model.rotation.set(0, TURN, 0)
        model.scale.setScalar(0.88)
      })
      return view()
    })

    const cheer = (id: AnimalId, model: Group) => void stage.tween(900, t => signature(id, model, 0, t))
    for (const { id, model } of pen) {
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', id)
      shell.actions.append(button)
      stage.bind(button, model)
      shell.press(button, () => {
        cheer(id, model)
        shell.say(RIDDLES[id].sound, `sound-${id}`)
      })
      cheer(id, model)
    }
    shell.setPrompt('Semua sudah ketemu!', 'Ketuk hewan untuk menyapanya.')
    shell.say('Hore! Semua hewan sudah ketemu!', 'finale')
  }

  return { round, finale }
}
