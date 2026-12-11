import {
  CanvasTexture, ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry,
  SphereGeometry, SRGBColorSpace,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const BLOCK_COLORS = [
  { hex: '#e47c37', num: 0xe47c37 },
  { hex: '#488e56', num: 0x488e56 },
  { hex: '#8273bc', num: 0x8273bc },
  { hex: '#3d8cb3', num: 0x3d8cb3 },
  { hex: '#da6851', num: 0xda6851 },
  { hex: '#d89b28', num: 0xd89b28 },
] as const

const WAGON_COLORS = [0xde7762, 0xedbe56, 0x69b9aa, 0x8273bc, 0xf28b52, 0x61a676]

const materials = new Map<number, MeshStandardMaterial>()
function paint(color: number, roughness = 0.78) {
  const key = color * 100 + Math.round(roughness * 100)
  let material = materials.get(key)
  if (!material) {
    material = new MeshStandardMaterial({ color, roughness })
    materials.set(key, material)
  }
  return material
}

function roundedBox(
  group: Group, color: number, w: number, h: number, d: number,
  x: number, y: number, z: number, radius = 0.06,
) {
  const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), paint(color))
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function cylinder(
  group: Group, color: number, radiusTop: number, radiusBottom: number, height: number,
  x: number, y: number, z: number, radial = 18,
) {
  const mesh = new Mesh(new CylinderGeometry(radiusTop, radiusBottom, height, radial), paint(color))
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function ball(group: Group, color: number, radius: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) {
  const mesh = new Mesh(new SphereGeometry(radius, 16, 12), paint(color))
  mesh.position.set(x, y, z)
  mesh.scale.set(sx, sy, sz)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function makeTexture(size: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void) {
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

function tileMaterial(texture: CanvasTexture | null, fallback: number) {
  return texture
    ? new MeshStandardMaterial({ map: texture, roughness: 0.72 })
    : paint(fallback, 0.72)
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function letterTexture(letter: string, accentHex: string, badge?: string) {
  return makeTexture(256, (ctx, s) => {
    ctx.fillStyle = '#fff5dc'
    ctx.fillRect(0, 0, s, s)

    ctx.strokeStyle = accentHex
    ctx.lineWidth = 22
    roundRectPath(ctx, 16, 16, s - 32, s - 32, 34)
    ctx.stroke()

    ctx.strokeStyle = '#e7cf98'
    ctx.lineWidth = 4
    roundRectPath(ctx, 32, 32, s - 64, s - 64, 24)
    ctx.stroke()

    if (badge) {
      ctx.fillStyle = accentHex
      roundRectPath(ctx, s / 2 - 44, 34, 88, 36, 18)
      ctx.fill()
      ctx.fillStyle = '#fff8e5'
      ctx.font = '800 22px "Lilita One", "Trebuchet MS", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(badge, s / 2, 53)
    }

    ctx.fillStyle = '#253c34'
    ctx.font = `900 ${badge ? 132 : 158}px "Lilita One", "Trebuchet MS", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(letter, s / 2, badge ? s * 0.61 : s * 0.54)
  })
}

function cargoTexture(letter: string, word: string, emoji: string) {
  return makeTexture(256, (ctx, s) => {
    ctx.fillStyle = '#fff7e0'
    ctx.fillRect(0, 0, s, s)

    ctx.strokeStyle = '#d79e54'
    ctx.lineWidth = 18
    roundRectPath(ctx, 12, 12, s - 24, s - 24, 30)
    ctx.stroke()

    ctx.fillStyle = '#dff2d8'
    roundRectPath(ctx, 28, 28, s - 56, 134, 22)
    ctx.fill()

    ctx.font = '94px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(emoji, s / 2, 100)

    ctx.fillStyle = '#2a5943'
    roundRectPath(ctx, 28, 174, 46, 46, 14)
    ctx.fill()
    ctx.fillStyle = '#fff7df'
    ctx.font = '900 28px "Lilita One", "Trebuchet MS", sans-serif'
    ctx.fillText(letter, 51, 198)

    ctx.fillStyle = '#33281d'
    ctx.font = '800 30px "Lilita One", "Trebuchet MS", sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(word, 84, 198, s - 112)
  })
}

export function railwayTrack(length: number) {
  const group = new Group()
  const count = Math.max(4, Math.floor(length / 0.56))
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 0.56
    roundedBox(group, 0x8f5b38, 0.2, 0.08, 1.34, x, 0.04, 0, 0.025)
  }
  for (const z of [-0.39, 0.39]) {
    roundedBox(group, 0x767f7a, length, 0.08, 0.09, 0, 0.11, z, 0.02)
  }
  return group
}

function addWheelSet(group: Group, xPositions: number[], radius: number, y: number, zSpan = 0.44) {
  const wheels: Mesh[] = []
  for (const x of xPositions) {
    for (const side of [-1, 1]) {
      const wheel = cylinder(group, 0x4f3626, radius, radius, 0.11, x, y, side * zSpan, 18)
      wheel.rotation.x = Math.PI / 2
      const hub = cylinder(group, 0xf8d39e, radius * 0.46, radius * 0.46, 0.13, x, y, side * zSpan, 12)
      hub.rotation.x = Math.PI / 2
      wheels.push(wheel)
    }
  }
  return wheels
}

export function locomotive() {
  const group = new Group()
  const wheels = addWheelSet(group, [-0.62, 0.02, 0.64], 0.19, 0.3, 0.43)

  // Chassis & cowcatcher
  roundedBox(group, 0x5c3e2b, 2.08, 0.2, 1.02, 0, 0.43, 0, 0.05)
  const bumper = new Mesh(new ConeGeometry(0.24, 0.36, 4), paint(0xda6851))
  bumper.position.set(-1.14, 0.36, 0)
  bumper.rotation.set(0, Math.PI / 4, Math.PI / 2)
  bumper.castShadow = true
  group.add(bumper)
  roundedBox(group, 0x7c5035, 0.22, 0.11, 0.24, 1.1, 0.41, 0, 0.03)

  // Boiler & trim bands
  const boiler = cylinder(group, 0x5fb3a2, 0.42, 0.42, 1.08, -0.34, 0.88, 0, 20)
  boiler.rotation.z = Math.PI / 2
  for (const x of [-0.74, -0.34, 0.06]) {
    const band = cylinder(group, 0xf8ce76, 0.435, 0.435, 0.06, x, 0.88, 0, 20)
    band.rotation.z = Math.PI / 2
  }
  const frontCap = cylinder(group, 0x424a46, 0.39, 0.39, 0.12, -0.9, 0.88, 0, 20)
  frontCap.rotation.z = Math.PI / 2
  const lamp = cylinder(group, 0xffe583, 0.12, 0.12, 0.1, -0.98, 1.03, 0, 14)
  lamp.rotation.z = Math.PI / 2

  // Smokestack & steam puffs
  cylinder(group, 0x4b3b34, 0.15, 0.11, 0.48, -0.68, 1.44, 0, 14)
  cylinder(group, 0xf8ce76, 0.18, 0.15, 0.09, -0.68, 1.69, 0, 14)
  cylinder(group, 0xf28b52, 0.14, 0.17, 0.16, -0.18, 1.32, 0, 14)
  const smoke = new Group()
  smoke.position.set(-0.68, 1.9, 0)
  ball(smoke, 0xffffff, 0.15, 0, 0, 0)
  ball(smoke, 0xfff8eb, 0.18, 0.16, 0.18, 0.03)
  ball(smoke, 0xf4f9f6, 0.13, 0.34, 0.34, -0.02)
  group.add(smoke)

  // Cab & purple roof
  roundedBox(group, 0xf28b52, 0.88, 0.94, 0.98, 0.56, 0.98, 0, 0.07)
  roundedBox(group, 0x8273bc, 1.04, 0.15, 1.12, 0.56, 1.5, 0, 0.06)
  roundedBox(group, 0xfbe4ae, 0.72, 0.08, 0.9, 0.56, 1.58, 0, 0.03)
  for (const side of [-1, 1]) {
    roundedBox(group, 0x74bbc9, 0.38, 0.34, 0.06, 0.56, 1.12, side * 0.49, 0.03)
  }

  return { group, wheels, smoke }
}

export function wagon(colorIndex: number) {
  const group = new Group()
  const wheels = addWheelSet(group, [-0.46, 0.46], 0.17, 0.28, 0.42)
  const color = WAGON_COLORS[colorIndex % WAGON_COLORS.length]

  roundedBox(group, 0x65432d, 1.52, 0.15, 0.98, 0, 0.41, 0, 0.04)
  roundedBox(group, color, 1.46, 0.16, 0.94, 0, 0.54, 0, 0.05)
  for (const x of [-0.8, 0.8]) {
    roundedBox(group, 0x7c5035, 0.16, 0.09, 0.18, x, 0.4, 0, 0.02)
  }
  for (const z of [-0.44, 0.44]) {
    roundedBox(group, 0xfff1cd, 1.38, 0.09, 0.07, 0, 0.65, z, 0.025)
  }
  return { group, wheels, deckY: 0.62 }
}

export function mysteryCrate(letter: string, tintIndex: number) {
  const group = new Group()
  const palette = BLOCK_COLORS[tintIndex % BLOCK_COLORS.length]

  // Crate walls & corners
  roundedBox(group, 0xd89f63, 0.96, 0.68, 0.82, 0, 0.34, 0, 0.04)
  for (const x of [-0.43, 0.43]) {
    for (const z of [-0.36, 0.36]) {
      roundedBox(group, 0x8f5934, 0.12, 0.7, 0.12, x, 0.35, z, 0.02)
    }
  }

  // Front letter plaque
  const plaque = new Mesh(
    new PlaneGeometry(0.56, 0.52),
    tileMaterial(letterTexture(letter, palette.hex, '?'), palette.num),
  )
  plaque.position.set(0, 0.34, 0.415)
  group.add(plaque)

  // Hinged lid at back edge
  const lid = new Group()
  lid.position.set(0, 0.68, -0.41)
  roundedBox(lid, 0xc48248, 1.02, 0.12, 0.88, 0, 0.05, 0.41, 0.04)
  roundedBox(lid, 0xf8ce76, 0.24, 0.14, 0.1, 0, 0.05, 0.84, 0.025)
  group.add(lid)

  const cargoMount = new Group()
  cargoMount.position.set(0, 0.42, 0)
  group.add(cargoMount)

  return { group, lid, cargoMount }
}

export function cargoDisplay(letter: string, word: string, emoji: string) {
  const group = new Group()
  cylinder(group, 0xf8ce76, 0.22, 0.3, 0.18, 0, 0.09, 0, 16)
  const board = new Group()
  board.position.set(0, 0.64, 0)
  board.rotation.x = -0.18
  roundedBox(board, 0xac693d, 1.04, 1.04, 0.15, 0, 0, 0, 0.07)

  const face = new Mesh(
    new PlaneGeometry(0.92, 0.92),
    tileMaterial(cargoTexture(letter, word, emoji), 0xfff5dc),
  )
  face.position.set(0, 0, 0.079)
  board.add(face)

  const star = ball(board, 0xffca54, 0.11, 0, 0.56, 0.04, 1, 1, 0.55)
  star.castShadow = false
  group.add(board)
  return group
}

export function letterBlock(letter: string, tintIndex: number) {
  const group = new Group()
  const palette = BLOCK_COLORS[tintIndex % BLOCK_COLORS.length]
  const size = 1.18
  const half = size / 2

  roundedBox(group, palette.num, size, size, size, 0, half, 0, 0.13)
  const faceGeo = new PlaneGeometry(0.88, 0.88)
  const faceMat = tileMaterial(letterTexture(letter, palette.hex), 0xfff5dc)

  const front = new Mesh(faceGeo, faceMat)
  front.position.set(0, half, half + 0.005)
  group.add(front)

  const top = new Mesh(faceGeo, faceMat)
  top.position.set(0, size + 0.005, 0)
  top.rotation.x = -Math.PI / 2
  group.add(top)

  return group
}

export function stationLamp() {
  const group = new Group()
  cylinder(group, 0x65432d, 0.18, 0.24, 0.14, 0, 0.07, 0, 12)
  cylinder(group, 0x65432d, 0.07, 0.08, 1.5, 0, 0.82, 0, 10)
  roundedBox(group, 0x65432d, 0.42, 0.08, 0.09, 0.18, 1.52, 0, 0.02)
  roundedBox(group, 0xf8db80, 0.26, 0.28, 0.26, 0.34, 1.32, 0, 0.05)
  const cap = new Mesh(new ConeGeometry(0.24, 0.18, 8), paint(0x4b3b34))
  cap.position.set(0.34, 1.52, 0)
  cap.castShadow = true
  group.add(cap)
  return group
}
