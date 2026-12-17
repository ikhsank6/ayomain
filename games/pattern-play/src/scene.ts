import type { ShellContext, ShellGame } from '@platform/game-kit/shell'
import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3,
} from 'three'
import { patternAt, tiles, type Tile } from './patterns'

const pitch = Math.sin(Math.atan(4.4 / 12))
const spacing = 1.16
const column = (index: number, length: number, step: number) => (index - (length - 1) / 2) * step

export function patternGame(shell: ShellContext): ShellGame {
  const { stage } = shell
  const strip = new Group()
  const choices = new Group()
  const flight = new Group()
  const plants = new Group()
  stage.scene.add(strip, choices, flight, plants)
  const cube = new BoxGeometry(1, 1, 1)
  const ball = new SphereGeometry(1, 14, 9)
  const pot = new CylinderGeometry(0.42, 0.28, 0.53, 16)
  const shapes = {
    square: new BoxGeometry(0.76, 0.74, 0.24),
    circle: new CylinderGeometry(0.4, 0.4, 0.24, 36).rotateX(-Math.PI / 2),
    triangle: new CylinderGeometry(0.49, 0.49, 0.24, 3).rotateX(-Math.PI / 2),
  }
  const wood = new MeshStandardMaterial({ color: 0xa77144, roughness: 0.86 })
  const rim = new MeshStandardMaterial({ color: 0xd1a067, roughness: 0.88 })
  const slot = new MeshStandardMaterial({ color: 0xffdf99, roughness: 0.9 })
  const empty = new MeshStandardMaterial({ color: 0x8d6750, roughness: 0.94 })
  const hint = new MeshStandardMaterial({ color: 0x8bc99b, roughness: 0.87 })
  const tileMaterials = new Map(Object.entries(tiles).map(([id, { color }]) => [id, {
    edges: new MeshStandardMaterial({ color: new Color(color).multiplyScalar(0.57), roughness: 0.86 }),
    face: new MeshStandardMaterial({ color, roughness: 0.66 }),
  }]))

  function slab(group: Group, material: MeshStandardMaterial, x: number, y: number, z: number,
    width: number, height: number, depth: number,
  ) {
    const mesh = new Mesh(cube, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(width, height, depth)
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }

  function makeTile(id: Tile) {
    const geometry = shapes[tiles[id].shape]
    const materials = tileMaterials.get(id)!
    const group = new Group()
    const base = new Mesh(geometry, materials.edges)
    const face = new Mesh(geometry, materials.face)
    face.scale.set(0.88, 0.88, 0.75)
    face.position.z = 0.075
    base.castShadow = true
    group.add(base, face)
    return group
  }

  const marker = document.createElement('canvas')
  marker.width = marker.height = 96
  const ink = marker.getContext('2d')!
  ink.fillStyle = '#fff4c2'
  ink.font = 'bold 80px system-ui'
  ink.textAlign = 'center'
  ink.textBaseline = 'middle'
  ink.fillText('?', 48, 50)
  const questionTexture = new CanvasTexture(marker)
  questionTexture.colorSpace = SRGBColorSpace
  const question = new Mesh(new PlaneGeometry(0.68, 0.68), new MeshBasicMaterial({ map: questionTexture, transparent: true }))

  const terra = new MeshStandardMaterial({ color: 0xb77462, roughness: 0.93 })
  const foliage = new MeshStandardMaterial({ color: 0x5a9467, roughness: 0.94 })
  const petals = new MeshStandardMaterial({ color: 0xe991a5, roughness: 0.83 })
  for (const x of [-4.72, 4.72]) {
    const planter = new Mesh(pot, terra)
    planter.position.set(x, 0.26, -2.9)
    plants.add(planter)
    for (const [dx, y, z, size] of [[-0.22, 0.7, -2.95, 0.22], [0.22, 0.67, -2.84, 0.23], [0, 0.86, -2.9, 0.32]]) {
      const leaf = new Mesh(ball, foliage)
      leaf.position.set(x + dx, y, z)
      leaf.scale.set(size, size * 0.83, size)
      plants.add(leaf)
    }
    for (let petal = 0; petal < 5; petal++) {
      const angle = petal * Math.PI * 2 / 5
      const bloom = new Mesh(ball, petals)
      bloom.position.set(x + Math.sin(angle) * 0.145, 1.17 + Math.cos(angle) * 0.145, -2.67)
      bloom.scale.set(0.117, 0.125, 0.08)
      plants.add(bloom)
    }
    const center = new Mesh(ball, slot)
    center.position.set(x, 1.17, -2.59)
    center.scale.setScalar(0.084)
    plants.add(center)
  }

  const cover = document.createElement('div')
  cover.className = 'pattern-cover'
  cover.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < 4; i++) cover.append(document.createElement('span'))
  const coverGap = cover.lastElementChild!
  coverGap.className = 'pattern-question'
  coverGap.textContent = '?'
  document.querySelector('.splash')?.append(cover)

  function arrange(finale = false) {
    stage.arrange(wide => {
      plants.visible = wide
      strip.position.z = finale ? -0.3 : wide ? -2.2 : -5.1
      choices.position.z = wide ? 2.65 : 5.05
      for (const choice of choices.children) choice.scale.setScalar(wide ? 1 : 1.2)
      return {
        width: wide ? 10.7 : 8.85,
        height: wide ? 6.9 : 10.6,
        center: new Vector3(0, 0, wide ? -0.3 : 0.17 / pitch),
      }
    })
  }

  function round() {
    const { sequence, gap, blockLength, choices: options, answer } = patternAt(shell.level)
    const gapX = column(gap, sequence.length, spacing)
    const correctLabel = tiles[answer].label
    strip.clear()
    choices.clear()
    flight.clear()
    slab(strip, wood, 0, 0.14, 0, sequence.length * spacing + 0.38, 0.28, 1.48)
    slab(strip, rim, 0, 0.31, 0, sequence.length * spacing + 0.24, 0.08, 1.34)

    const firstBlock: Mesh[] = []
    const description = document.createElement('ol')
    description.className = 'screen-reader'
    description.setAttribute('aria-label', 'Urutan pola')
    sequence.forEach((id, index) => {
      const x = column(index, sequence.length, spacing)
      const missing = index === gap
      const backing = slab(strip, missing ? empty : slot, x, 0.64, -0.17, 1.04, 0.92, 0.19)
      if (index < blockLength) firstBlock.push(backing)
      if (missing) {
        question.position.set(x, 0.65, 0.17)
        question.visible = true
        strip.add(question)
      } else {
        const token = makeTile(id)
        token.position.set(x, 0.65, 0.09)
        strip.add(token)
      }
      const label = document.createElement('li')
      label.textContent = missing ? 'Tempat kosong' : tiles[id].label
      description.append(label)
    })
    shell.actions.append(description)

    const cards = options.map((id, index) => {
      const block = new Group()
      const mesh = makeTile(id)
      slab(block, wood, 0, 0.15, 0, 1.58, 0.3, 1.33)
      slab(block, slot, 0, 0.61, -0.13, 1.42, 0.96, 0.21)
      mesh.position.set(0, 0.63, 0.09)
      mesh.scale.setScalar(1.12)
      block.add(mesh)
      block.position.x = column(index, options.length, 2.14)
      choices.add(block)
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-label', tiles[id].label)
      shell.actions.append(button)
      return { id, block, mesh, button }
    })
    arrange()

    const prompt = sequence.map((id, index) => index === gap ? 'kosong' : tiles[id].label.toLowerCase()).join(', ')
    shell.setPrompt('Isi tempat yang kosong', 'Pilih keping yang melanjutkan pola.')
    shell.instruct(`Urutannya ${prompt}. Keping mana yang mengisi tempat kosong?`, 'pattern')

    for (const card of cards) {
      stage.bind(card.button, card.block)
      shell.press(card.button, () => {
        if (shell.locked) return
        if (card.id === answer) {
          if (!shell.solved(stage.reducedMotion ? 460 : 960)) return
          for (const item of cards) item.button.disabled = true
          shell.setPrompt('Polanya lengkap!', `${correctLabel} pas di tempat kosong.`)
          shell.say(`Betul! ${correctLabel} melengkapi pola.`, 'correct')
          const moving = makeTile(answer)
          flight.add(moving)
          card.mesh.visible = false
          void stage.tween(490, progress => {
            const t = progress * progress * (3 - 2 * progress)
            moving.position.set(
              card.block.position.x * (1 - t) + gapX * t,
              0.65 + Math.sin(Math.PI * t) * 0.77,
              choices.position.z * (1 - t) + strip.position.z * t + 0.09,
            )
            moving.rotation.y = Math.sin(Math.PI * t) * 0.55
            if (progress === 1) {
              question.visible = false
              moving.position.set(gapX, 0.65, 0.09)
              strip.add(moving)
            }
          })
          return
        }

        const level = shell.missed()
        card.button.classList.add('wrong')
        if (level) for (const backing of firstBlock) backing.material = hint
        if (level === 2) cards.find(item => item.id === answer)?.button.classList.add('hinted')
        const clue = level === 2 ? `Coba ${correctLabel.toLowerCase()}.`
          : level === 1 ? 'Lihat kelompok keping hijau. Kelompok itu berulang.'
            : 'Lihat bagian pola yang berulang.'
        shell.setPrompt('Coba lagi', clue)
        shell.say(clue, 'hint')
        void stage.tween(275, t => { card.mesh.rotation.z = Math.sin(t * Math.PI * 4) * (1 - t) * 0.19 })
      })
    }
  }

  function finale() {
    choices.clear()
    arrange(true)
    shell.setPrompt('Semua pola lengkap!', 'Kamu berhasil mengisi enam pola.')
    shell.say('Hebat! Kamu berhasil mengisi enam pola.', 'finale')
  }

  return { round, finale }
}
