import { Group, Vector3 } from 'three'
import type { ShellContext, ShellGame } from '@platform/game-kit/shell'
import { animateToy, makeShapeMesh, shapeBlockChoice, toyAssembly, turntable } from './models'
import { buildStepOptions, partLabel, TOY_BLUEPRINTS, type ToyBlueprint } from './shapes'

const PITCH = Math.sin(Math.atan(4.4 / 12))

/** A point on the ground that appears `up` units above the middle of the screen. */
const ground = (x: number, up: number) => new Vector3(x, 0, -up / PITCH)
const ease = (t: number) => t * t * (3 - 2 * t)

function row(index: number, total: number, spacing: number) {
  return (index - (total - 1) / 2) * spacing
}

export function workshopGame(shell: ShellContext): ShellGame {
  const { stage } = shell
  const bench = new Group()
  const props = new Group()
  const shelf = new Group()
  const table = turntable()
  const completed: { blueprint: ToyBlueprint; root: Group }[] = []

  bench.add(table.group, shelf, props)
  stage.scene.add(bench)

  let wide = true
  let inFinale = false
  let dragStart: { id: number; x: number; rot: number } | undefined

  const canvas = stage.scene.parent as unknown // unused; listen on actions parent (.stage)
  void canvas
  const stageHost = shell.actions.parentElement!

  function onPointerDown(event: PointerEvent) {
    if (event.target !== stageHost.querySelector('canvas') || shell.locked) return
    dragStart = { id: event.pointerId, x: event.clientX, rot: table.platter.rotation.y }
  }
  function onPointerMove(event: PointerEvent) {
    if (!dragStart || dragStart.id !== event.pointerId) return
    table.platter.rotation.y = dragStart.rot + (event.clientX - dragStart.x) * 0.012
    stage.refresh()
  }
  function onPointerUp(event: PointerEvent) {
    if (dragStart?.id === event.pointerId) dragStart = undefined
  }

  stageHost.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)

  function view() {
    if (inFinale) {
      return wide
        ? { width: 11.4, height: 6.8, center: ground(0, 0.1) }
        : { width: 6.2, height: 9.2, center: ground(0, 0.1) }
    }
    return wide
      ? { width: 9.6, height: 6.8, center: ground(0, 0.05) }
      : { width: 5.2, height: 8.8, center: ground(0, 0.25) }
  }

  function shelfSlot(index: number) {
    if (wide) {
      const side = index % 2 ? 1 : -1
      return ground(side * (2.4 + Math.floor(index / 2) * 1.15), 0.75)
    }
    return ground(row(index, 5, 1.05), 1.95)
  }

  function layoutShelf() {
    completed.forEach(({ root }, index) => {
      if (inFinale) {
        if (wide) {
          root.position.copy(ground(row(index, completed.length, 1.78), -0.35))
          root.scale.setScalar(0.9)
        } else {
          const line = Math.floor(index / 3)
          root.position.copy(ground(row(index % 3, 3, 1.82), line === 0 ? 0.55 : -1.85))
          root.scale.setScalar(0.84)
        }
        root.rotation.set(0, 0.25, 0)
      } else {
        root.position.copy(shelfSlot(index))
        root.scale.setScalar(wide ? 0.48 : 0.4)
        root.rotation.set(0, 0.25, 0)
      }
    })
  }

  function round() {
    const blueprint = TOY_BLUEPRINTS[(shell.level - 1) % TOY_BLUEPRINTS.length]
    const assembly = toyAssembly(blueprint)
    table.group.visible = true
    table.platter.rotation.y = 0.26
    table.mount.clear()
    table.mount.add(assembly.root)

    let step = 0
    let stepBusy = false
    let choices: { shape: string; color: string; group: Group; button: HTMLButtonElement; tried: boolean }[] = []

    const choiceSlot = (index: number, count: number) => {
      if (wide) return ground(row(index, count, count === 4 ? 2.08 : 2.45), -2.0)
      if (count <= 2) return ground(row(index, count, 2.25), -1.65)
      const line = Math.floor(index / 2)
      const inLine = Math.min(2, count - line * 2)
      return ground(row(index % 2, inLine, 2.12), line ? -2.95 : -1.22)
    }

    const spinButton = document.createElement('button')
    spinButton.type = 'button'
    spinButton.setAttribute('aria-label', `Putar ${blueprint.name} 3D`)
    shell.press(spinButton, () => {
      if (shell.locked || stepBusy) return
      const startRot = table.platter.rotation.y
      void stage.tween(480, t => {
        table.platter.rotation.y = startRot + Math.PI * ease(t)
      })
    })

    function mountStep() {
      const part = blueprint.parts[step]
      const slot = assembly.slots[step]
      slot.ghost.visible = true
      props.clear()
      shell.actions.replaceChildren()
      stage.clear()

      const options = buildStepOptions(part, shell.level, Math.random)
      choices = options.map(opt => {
        const block = shapeBlockChoice(opt.shape, opt.color)
        props.add(block.group)
        const button = document.createElement('button')
        button.type = 'button'
        button.setAttribute('aria-label', opt.label)
        return { shape: opt.shape, color: opt.color, group: block.group, button, tried: false }
      })
      shell.actions.append(...choices.map(item => item.button), spinButton)

      let arrivalDone = false
      stage.arrange(isWide => {
        wide = isWide
        table.group.position.copy(ground(0, wide ? 0.32 : 0.72))
        table.group.scale.setScalar(wide ? 1 : 0.88)
        layoutShelf()
        choices.forEach((item, index) => {
          item.group.position.copy(choiceSlot(index, choices.length))
          if (!arrivalDone) item.group.scale.setScalar(0.01)
        })
        return view()
      })

      for (const item of choices) {
        stage.bind(item.button, item.group)
        shell.press(item.button, () => {
          if (shell.locked || stepBusy || item.tried) return
          if (item.shape === part.shape && item.color === part.color) void placePart(item)
          else wrong(item)
        })
      }
      stage.bind(spinButton, table.group)

      const label = partLabel(part.shape, part.color)
      shell.setPrompt(`Rakit ${blueprint.name}`, `Pasang ${label} (${step + 1}/${blueprint.parts.length})`)
      shell.instruct(`Pasang ${label}.`, `find-${part.shape}-${part.color}`)

      void stage.tween(380, t => {
        const p = ease(t)
        const s = Math.max(0.01, p)
        for (const item of choices) item.group.scale.setScalar(s)
        if (t === 1) arrivalDone = true
      })
    }

    function wrong(choice: typeof choices[number]) {
      choice.tried = true
      choice.button.disabled = true
      choice.button.classList.add('tried')
      const part = blueprint.parts[step]
      const hint = shell.missed()
      if (hint >= 1 || choices.length === 2) {
        const right = choices.find(item => item.shape === part.shape && item.color === part.color)
        right?.button.classList.add('hinted')
      }
      if (document.activeElement === choice.button) {
        shell.actions.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true })
      }
      const targetLabel = partLabel(part.shape, part.color)
      shell.setPrompt(`Rakit ${blueprint.name}`, `Cari ${targetLabel}!`)
      shell.say(`Bukan, cari ${targetLabel}.`, `wrong-${choice.shape}-${choice.color}`)
      void stage.tween(400, t => {
        choice.group.rotation.z = Math.sin(t * Math.PI * 4) * 0.22 * (1 - t)
        choice.group.scale.setScalar(1 - 0.14 * ease(t))
      })
    }

    async function placePart(winner: typeof choices[number]) {
      const usedKeyboard = document.activeElement === winner.button
      stepBusy = true
      const part = blueprint.parts[step]
      const slot = assembly.slots[step]
      const isFinalStep = step + 1 >= blueprint.parts.length
      if (isFinalStep && !shell.solved(2600)) return

      for (const item of choices) item.button.disabled = true
      const flying = makeShapeMesh(part.shape, part.color, false)
      flying.position.copy(winner.group.position).add(new Vector3(0, 0.7, 0))
      flying.scale.setScalar(0.95)
      props.add(flying)

      const targetWorld = new Vector3(
        table.group.position.x + part.pos[0],
        table.group.position.y + 0.26 + part.pos[1],
        table.group.position.z + part.pos[2],
      )
      const from = flying.position.clone()
      const startScale = flying.scale.clone()
      const endScale = new Vector3(...part.scale)
      const others = choices.filter(item => item !== winner)

      await stage.tween(440, t => {
        const p = ease(t)
        for (const item of others) item.group.scale.setScalar(Math.max(0.001, 1 - p))
        winner.group.scale.setScalar(Math.max(0.001, 1 - p))
        flying.position.lerpVectors(from, targetWorld, p)
        flying.position.y += Math.sin(Math.PI * t) * 1.15
        flying.scale.lerpVectors(startScale, endScale, p)
        flying.rotation.y = (1 - p) * Math.PI
      })

      props.clear()
      slot.ghost.visible = false
      slot.solid.visible = true

      if (!isFinalStep) {
        step++
        shell.say('Pas! Sekarang pasang bagian berikutnya.', 'step-ok')
        await stage.tween(260, t => {
          table.mount.scale.setScalar(1 + Math.sin(Math.PI * t) * 0.08)
        })
        stepBusy = false
        mountStep()
        if (usedKeyboard) choices[0]?.button.focus({ preventScroll: true })
        return
      }

      // Final piece snapped in: reveal finishing details and animate the toy!
      assembly.details.visible = true
      shell.actions.replaceChildren()
      shell.setPrompt(`Hore! ${blueprint.name} jadi!`, 'Lihat mainanmu beraksi!')
      shell.say(`Hore! ${blueprint.name} sudah jadi!`, `done-${blueprint.id}`)

      await stage.tween(1150, t => animateToy(blueprint.id, assembly.root, t))
      assembly.root.position.set(0, 0, 0)
      assembly.root.rotation.set(0, 0, 0)
      assembly.root.scale.setScalar(1)

      shelf.add(assembly.root)
      completed.push({ blueprint, root: assembly.root })
      layoutShelf()
    }

    mountStep()
  }

  function finale() {
    inFinale = true
    props.clear()
    table.group.visible = false
    stageHost.removeEventListener('pointerdown', onPointerDown)
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerUp)

    stage.arrange(isWide => {
      wide = isWide
      layoutShelf()
      return view()
    })

    for (const item of completed) {
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', item.blueprint.name)
      shell.actions.append(button)
      stage.bind(button, item.root)

      const basePos = item.root.position.clone()
      const baseScale = item.root.scale.x
      const play = () => void stage.tween(950, t => {
        animateToy(item.blueprint.id, item.root, t, baseScale, basePos.y)
        item.root.position.x = basePos.x
        item.root.position.z = basePos.z
      })
      shell.press(button, () => {
        play()
        shell.say(`Hore! ${item.blueprint.name} sudah jadi!`, `done-${item.blueprint.id}`)
      })
      play()
    }

    shell.setPrompt('Semua mainan selesai dirakit!', 'Ketuk tiap mainan 3D untuk melihatnya beraksi lagi.')
    shell.say('Hebat! Semua mainan kayu sudah selesai dirakit!', 'finale')
  }

  return { round, finale }
}
