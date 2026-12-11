import {
  CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry,
  SphereGeometry, SRGBColorSpace,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { HijaiyahLetter, HijaiyahMode } from './hijaiyah'

const TILE_PALETTE = [
  { hex: '#2c7873', num: 0x2c7873 },
  { hex: '#d97b3e', num: 0xd97b3e },
  { hex: '#6c58a3', num: 0x6c58a3 },
  { hex: '#488e56', num: 0x488e56 },
  { hex: '#c85e53', num: 0xc85e53 },
  { hex: '#c7922c', num: 0xc7922c },
] as const

const materials = new Map<string, MeshStandardMaterial>()
function paint(color: number, roughness = 0.76, emissive = 0x000000, emissiveIntensity = 0) {
  const key = `${color}:${roughness}:${emissive}:${emissiveIntensity}`
  let mat = materials.get(key)
  if (!mat) {
    mat = new MeshStandardMaterial({ color, roughness, emissive, emissiveIntensity })
    materials.set(key, mat)
  }
  return mat
}

function roundedBox(
  group: Group, color: number, w: number, h: number, d: number,
  x: number, y: number, z: number, radius = 0.05,
) {
  const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), paint(color))
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function cylinder(
  group: Group, color: number, rTop: number, rBottom: number, h: number,
  x: number, y: number, z: number, radial = 12,
) {
  const mesh = new Mesh(new CylinderGeometry(rTop, rBottom, h, radial), paint(color))
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function starFinial(group: Group, color: number, size: number, x: number, y: number, z: number) {
  const star = new Group()
  star.position.set(x, y, z)
  for (const angle of [0, Math.PI / 4]) {
    const piece = new Mesh(new RoundedBoxGeometry(size, size, size * 0.35, 2, size * 0.12), paint(color, 0.55, color, 0.25))
    piece.rotation.z = angle
    piece.castShadow = true
    star.add(piece)
  }
  const core = new Mesh(new SphereGeometry(size * 0.26, 12, 10), paint(0xfff5c0, 0.45, 0xffd260, 0.4))
  core.position.z = size * 0.14
  star.add(core)
  group.add(star)
  return star
}

function makeTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  draw(ctx, size)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function tileMat(texture: CanvasTexture | null, fallback: number) {
  return texture ? new MeshStandardMaterial({ map: texture, roughness: 0.68 }) : paint(fallback, 0.68)
}

function drawTileFace(letter: HijaiyahLetter, accentHex: string) {
  return makeTexture(256, (ctx, s) => {
    ctx.fillStyle = '#fff6e1'
    ctx.fillRect(0, 0, s, s)

    ctx.strokeStyle = accentHex
    ctx.lineWidth = 20
    ctx.beginPath()
    ctx.roundRect(14, 14, s - 28, s - 28, 34)
    ctx.stroke()

    ctx.strokeStyle = '#e7cf98'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.roundRect(30, 30, s - 60, s - 60, 24)
    ctx.stroke()

    // Corner decorative stars
    ctx.fillStyle = accentHex
    for (const [cx, cy] of [[44, 44], [s - 44, 44], [44, s - 44], [s - 44, s - 44]]) {
      ctx.beginPath()
      ctx.arc(cx, cy, 5, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.fillStyle = '#1b3d39'
    ctx.font = '700 144px "Geeza Pro", "Noto Naskh Arabic", "Amiri", "Arial", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(letter.glyph, s / 2, s * 0.54)
  })
}

function drawClueFace(letter: HijaiyahLetter, mode: HijaiyahMode, revealLevel: number) {
  return makeTexture(256, (ctx, s) => {
    if (mode === 'shadow') {
      ctx.fillStyle = '#1c3e47'
      ctx.fillRect(0, 0, s, s)

      const grad = ctx.createRadialGradient(s / 2, s / 2, 16, s / 2, s / 2, s * 0.48)
      const alpha = Math.min(0.65, 0.24 + revealLevel * 0.16)
      grad.addColorStop(0, `rgba(255, 224, 130, ${alpha})`)
      grad.addColorStop(1, 'rgba(28, 62, 71, 0)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, s, s)

      ctx.strokeStyle = '#d9b45a'
      ctx.lineWidth = 14
      ctx.beginPath()
      ctx.roundRect(12, 12, s - 24, s - 24, 30)
      ctx.stroke()

      // Veiled golden silhouette of the Hijaiyah letter
      ctx.fillStyle = revealLevel >= 2 ? '#ffe999' : revealLevel === 1 ? '#d2b462' : '#7ea29d'
      ctx.font = '700 142px "Geeza Pro", "Noto Naskh Arabic", "Amiri", "Arial", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(letter.glyph, s / 2, s * 0.52)

      // Frosted mist bars that recede when hint increases
      if (revealLevel < 2) {
        ctx.fillStyle = revealLevel === 0 ? 'rgba(22, 54, 62, 0.34)' : 'rgba(22, 54, 62, 0.16)'
        for (let y = 38; y < s - 36; y += 26) {
          ctx.fillRect(28, y, s - 56, 8)
        }
      }
      return
    }

    if (mode === 'word') {
      ctx.fillStyle = '#fff8e5'
      ctx.fillRect(0, 0, s, s)
      ctx.strokeStyle = '#33847c'
      ctx.lineWidth = 16
      ctx.beginPath()
      ctx.roundRect(12, 12, s - 24, s - 24, 30)
      ctx.stroke()

      ctx.fillStyle = '#dff2ec'
      ctx.beginPath()
      ctx.roundRect(28, 26, s - 56, 128, 22)
      ctx.fill()

      ctx.font = '88px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(letter.emoji, s / 2, 92)

      ctx.fillStyle = '#245853'
      ctx.font = '800 32px "Lilita One", "Trebuchet MS", sans-serif'
      ctx.fillText(letter.word, s / 2, 182)

      ctx.fillStyle = '#6f5b43'
      ctx.font = '700 22px "Trebuchet MS", sans-serif'
      ctx.fillText(`(${letter.meaning})`, s / 2, 218)
      return
    }

    // 'listen' mode: clear bright Hijaiyah glyph + name badge
    ctx.fillStyle = '#fff8e5'
    ctx.fillRect(0, 0, s, s)
    ctx.strokeStyle = '#d99a44'
    ctx.lineWidth = 18
    ctx.beginPath()
    ctx.roundRect(12, 12, s - 24, s - 24, 30)
    ctx.stroke()

    ctx.fillStyle = '#1b3d39'
    ctx.font = '700 132px "Geeza Pro", "Noto Naskh Arabic", "Amiri", "Arial", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(letter.glyph, s / 2, s * 0.44)

    ctx.fillStyle = '#2c7873'
    ctx.beginPath()
    ctx.roundRect(48, 186, s - 96, 42, 16)
    ctx.fill()

    ctx.fillStyle = '#fff8e5'
    ctx.font = '800 25px "Lilita One", "Trebuchet MS", sans-serif'
    ctx.fillText(letter.name, s / 2, 208)
  })
}

function drawRewardFace(letter: HijaiyahLetter) {
  return makeTexture(256, (ctx, s) => {
    ctx.fillStyle = '#fff9e6'
    ctx.fillRect(0, 0, s, s)

    ctx.strokeStyle = '#e2a33a'
    ctx.lineWidth = 18
    ctx.beginPath()
    ctx.roundRect(12, 12, s - 24, s - 24, 30)
    ctx.stroke()

    ctx.fillStyle = '#e5f5ee'
    ctx.beginPath()
    ctx.roundRect(28, 26, s - 56, 128, 20)
    ctx.fill()

    ctx.font = '74px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(letter.emoji, s * 0.34, 92)

    ctx.fillStyle = '#1b3d39'
    ctx.font = '700 88px "Geeza Pro", "Noto Naskh Arabic", "Amiri", "Arial", sans-serif'
    ctx.fillText(letter.glyph, s * 0.72, 92)

    ctx.fillStyle = '#2c7873'
    ctx.font = '800 28px "Lilita One", "Trebuchet MS", sans-serif'
    ctx.fillText(`${letter.name} · ${letter.word}`, s / 2, 182)

    ctx.fillStyle = '#6f5b43'
    ctx.font = '700 22px "Trebuchet MS", sans-serif'
    ctx.fillText(letter.meaning, s / 2, 216)
  })
}

export function lanternPedestal() {
  const group = new Group()

  // Stepped octagonal courtyard base
  cylinder(group, 0xd8b282, 1.32, 1.46, 0.2, 0, 0.1, 0, 8)
  cylinder(group, 0xf2d9aa, 1.12, 1.24, 0.18, 0, 0.28, 0, 8)
  cylinder(group, 0x2c7873, 0.96, 1.06, 0.14, 0, 0.42, 0, 8)

  // 4 slim corner arch posts + canopy
  for (const x of [-0.72, 0.72]) {
    for (const z of [-0.46, 0.46]) {
      roundedBox(group, 0x9b633c, 0.12, 1.65, 0.12, x, 1.25, z, 0.03)
    }
  }
  roundedBox(group, 0x2c7873, 1.78, 0.16, 1.24, 0, 2.08, 0, 0.06)
  roundedBox(group, 0xe8b658, 1.54, 0.12, 1.02, 0, 2.21, 0, 0.05)
  starFinial(group, 0xffd257, 0.34, 0, 2.48, 0)

  const displayMount = new Group()
  displayMount.position.set(0, 1.24, 0.06)
  group.add(displayMount)

  return { group, displayMount }
}

export function cluePlaque(letter: HijaiyahLetter, mode: HijaiyahMode, revealLevel = 0) {
  const group = new Group()
  group.rotation.x = -0.14
  roundedBox(group, 0x8f5934, 1.28, 1.28, 0.14, 0, 0, 0, 0.07)
  const face = new Mesh(
    new PlaneGeometry(1.14, 1.14),
    tileMat(drawClueFace(letter, mode, revealLevel), mode === 'shadow' ? 0x1c3e47 : 0xfff8e5),
  )
  face.position.set(0, 0, 0.075)
  group.add(face)
  return group
}

export function rewardMedallion(letter: HijaiyahLetter) {
  const group = new Group()
  group.rotation.x = -0.14
  roundedBox(group, 0xdba03e, 1.32, 1.32, 0.16, 0, 0, 0, 0.08)
  const face = new Mesh(
    new PlaneGeometry(1.18, 1.18),
    tileMat(drawRewardFace(letter), 0xfff9e6),
  )
  face.position.set(0, 0, 0.085)
  group.add(face)
  starFinial(group, 0xffd863, 0.24, 0, 0.78, 0.03)
  return group
}

export function hijaiyahTile(letter: HijaiyahLetter, tintIndex: number) {
  const group = new Group()
  const palette = TILE_PALETTE[tintIndex % TILE_PALETTE.length]

  // Wooden base stand resting on y = 0
  roundedBox(group, 0x8c5733, 1.22, 0.16, 0.88, 0, 0.08, 0, 0.05)
  roundedBox(group, 0xc3854d, 1.04, 0.14, 0.62, 0, 0.2, -0.06, 0.04)

  // Angled chunky tile facing camera
  const tablet = new Group()
  tablet.position.set(0, 0.62, 0.02)
  tablet.rotation.x = -0.46
  roundedBox(tablet, palette.num, 1.22, 1.22, 0.24, 0, 0, 0, 0.1)

  const face = new Mesh(
    new PlaneGeometry(1.02, 1.02),
    tileMat(drawTileFace(letter, palette.hex), 0xfff6e1),
  )
  face.position.set(0, 0, 0.125)
  tablet.add(face)
  group.add(tablet)

  return group
}

export function starPillar() {
  const group = new Group()
  cylinder(group, 0xb88652, 0.34, 0.4, 0.16, 0, 0.08, 0, 8)
  cylinder(group, 0x8f5934, 0.14, 0.17, 0.92, 0, 0.62, 0, 8)
  roundedBox(group, 0x2c7873, 0.48, 0.1, 0.48, 0, 1.12, 0, 0.03)

  const unlitMat = new MeshStandardMaterial({ color: 0x9eb8b2, roughness: 0.6 })
  const litMat = new MeshStandardMaterial({ color: 0xffe073, roughness: 0.35, emissive: 0xf4a82a, emissiveIntensity: 0.65 })
  const crystal = new Mesh(new RoundedBoxGeometry(0.32, 0.42, 0.32, 2, 0.06), unlitMat)
  crystal.position.set(0, 1.38, 0)
  crystal.castShadow = true
  group.add(crystal)

  roundedBox(group, 0x2c7873, 0.5, 0.1, 0.5, 0, 1.64, 0, 0.03)
  const star = starFinial(group, 0x9eb8b2, 0.28, 0, 1.88, 0)
  star.scale.setScalar(0.72)

  const badgeMount = new Group()
  badgeMount.position.set(0, 1.36, 0.28)
  group.add(badgeMount)

  function setLit(lit: boolean) {
    crystal.material = lit ? litMat : unlitMat
    star.scale.setScalar(lit ? 1.05 : 0.72)
    star.traverse(child => {
      if (child instanceof Mesh) {
        child.material = lit ? litMat : unlitMat
      }
    })
  }

  return { group, star, badgeMount, setLit }
}
