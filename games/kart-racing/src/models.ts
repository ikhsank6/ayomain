import {
  BufferGeometry, CanvasTexture, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { TRACK_HALF_WIDTH, type Circuit, sampleAt } from './track'

export interface KartPalette {
  id: 'hero' | 'fox' | 'bunny' | 'bear'
  label: string
  emoji: string
  number: number
  body: number
  trim: number
  helmet: number
  skin: number
  suit: number
}

export const KART_PALETTES: readonly KartPalette[] = [
  { id: 'hero', label: 'Bima', emoji: '🏁', number: 1, body: 0x35b95a, trim: 0xffd24a, helmet: 0xf4973c, skin: 0xffc792, suit: 0x267f53 }, // Player: green/gold
  { id: 'fox', label: 'Rubah', emoji: '🦊', number: 2, body: 0xe65f52, trim: 0xfff3d4, helmet: 0xffe066, skin: 0xe68c4e, suit: 0xc2483c }, // Fox: red/white
  { id: 'bunny', label: 'Kelinci', emoji: '🐰', number: 3, body: 0x4592d6, trim: 0xfff3d4, helmet: 0x8fe3f5, skin: 0xf7e6df, suit: 0x346fa8 }, // Bunny: blue/sky
  { id: 'bear', label: 'Beruang', emoji: '🐻', number: 4, body: 0x8d72c9, trim: 0xf7b955, helmet: 0xf28b52, skin: 0xb67d50, suit: 0x6a50a3 }, // Bear: purple/gold
]

const mats = new Map<string, MeshStandardMaterial>()
function paint(color: number, roughness = 0.72, emissive = 0x000000, emissiveIntensity = 0) {
  const key = `${color}:${roughness}:${emissive}:${emissiveIntensity}`
  let m = mats.get(key)
  if (!m) {
    m = new MeshStandardMaterial({ color, roughness, emissive, emissiveIntensity })
    mats.set(key, m)
  }
  return m
}

function makeCanvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void) {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  draw(ctx, size)
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  return tex
}

function solid(group: Group, geo: BufferGeometry, color: number, x = 0, y = 0, z = 0, roughness = 0.72) {
  const mesh = new Mesh(geo, paint(color, roughness))
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function makeNumberBadgeTexture(num: number, accentHex: string) {
  return makeCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#fff9ea'
    ctx.beginPath()
    ctx.arc(s / 2, s / 2, s * 0.46, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 10
    ctx.strokeStyle = accentHex
    ctx.stroke()
    ctx.fillStyle = '#1e2c26'
    ctx.font = '900 72px "Lilita One", "Trebuchet MS", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(num), s / 2, s / 2 + 4)
  })
}

export function makeKart(palette: KartPalette) {
  const root = new Group()
  const chassis = new Group()
  root.add(chassis)

  const trimHex = `#${palette.trim.toString(16).padStart(6, '0')}`
  const badgeTex = makeNumberBadgeTexture(palette.number, trimHex)

  // Undertray & aerodynamic racing hull (+z forward)
  solid(chassis, new RoundedBoxGeometry(1.14, 0.16, 1.94, 2, 0.06), 0x262e33, 0, 0.24, 0.02, 0.85)
  solid(chassis, new RoundedBoxGeometry(1.02, 0.22, 1.76, 2, 0.08), palette.body, 0, 0.36, 0.02, 0.45)
  // Tapered front nose & racing hood
  solid(chassis, new RoundedBoxGeometry(0.84, 0.22, 0.88, 2, 0.09), palette.body, 0, 0.45, 0.56, 0.42)
  solid(chassis, new RoundedBoxGeometry(0.46, 0.08, 0.72, 2, 0.03), palette.trim, 0, 0.56, 0.56, 0.45)
  // Racing number plate on nose
  const nosePlate = new Mesh(
    new PlaneGeometry(0.36, 0.36),
    badgeTex ? new MeshStandardMaterial({ map: badgeTex, roughness: 0.45 }) : paint(0xfff9ea),
  )
  nosePlate.position.set(0, 0.61, 0.64)
  nosePlate.rotation.x = -Math.PI / 2 + 0.18
  chassis.add(nosePlate)

  // Front aero bumper & glowing headlights
  solid(chassis, new RoundedBoxGeometry(1.32, 0.16, 0.26, 2, 0.06), 0x323b40, 0, 0.26, 0.98, 0.75)
  solid(chassis, new RoundedBoxGeometry(1.12, 0.07, 0.14, 2, 0.03), palette.trim, 0, 0.35, 1.01, 0.5)
  for (const x of [-0.39, 0.39]) {
    solid(chassis, new CylinderGeometry(0.085, 0.095, 0.12, 12), 0x262e33, x, 0.42, 0.97, 0.5).rotation.x = Math.PI / 2
    const bulb = new Mesh(
      new CylinderGeometry(0.065, 0.065, 0.05, 12),
      paint(0xfff7cf, 0.2, 0xffe484, 0.75),
    )
    bulb.position.set(x, 0.42, 1.02)
    bulb.rotation.x = Math.PI / 2
    chassis.add(bulb)
  }

  // Sculpted sidepods & rear wheel fenders
  for (const side of [-1, 1]) {
    solid(chassis, new RoundedBoxGeometry(0.24, 0.22, 0.92, 2, 0.07), palette.body, side * 0.62, 0.34, 0.04, 0.48)
    solid(chassis, new RoundedBoxGeometry(0.26, 0.07, 0.78, 2, 0.03), palette.trim, side * 0.63, 0.44, 0.04, 0.45)
    solid(chassis, new RoundedBoxGeometry(0.28, 0.09, 0.42, 2, 0.04), palette.body, side * 0.72, 0.57, -0.62, 0.5)
  }

  // Rear engine cowl, brake taillights & multi-plane rear spoiler
  solid(chassis, new RoundedBoxGeometry(0.96, 0.28, 0.52, 2, 0.07), palette.body, 0, 0.54, -0.74, 0.48)
  for (const x of [-0.36, 0.36]) {
    const tail = new Mesh(
      new RoundedBoxGeometry(0.18, 0.08, 0.06, 1, 0.02),
      paint(0xff4f45, 0.35, 0xe82c22, 0.65),
    )
    tail.position.set(x, 0.56, -0.99)
    chassis.add(tail)
    solid(chassis, new RoundedBoxGeometry(0.09, 0.38, 0.16, 1, 0.02), 0x2c3438, x, 0.82, -0.84)
    solid(chassis, new RoundedBoxGeometry(0.05, 0.24, 0.44, 1, 0.02), palette.body, x * 1.56, 1.0, -0.86)
  }
  solid(chassis, new RoundedBoxGeometry(1.18, 0.09, 0.36, 2, 0.04), palette.trim, 0, 1.02, -0.86, 0.4)
  solid(chassis, new RoundedBoxGeometry(1.14, 0.05, 0.16, 1, 0.02), palette.body, 0, 1.07, -0.94, 0.45)

  // Exhaust twin pipes & dual-layer turbo flames (at -z rear)
  const flames = new Group()
  for (const x of [-0.24, 0.24]) {
    const pipe = solid(chassis, new CylinderGeometry(0.08, 0.1, 0.38, 12), 0x9ba6ad, x, 0.5, -0.96, 0.32)
    pipe.rotation.x = Math.PI / 2
    const tip = solid(chassis, new TorusGeometry(0.085, 0.02, 8, 12), 0x454f54, x, 0.5, -1.14, 0.3)
    tip.rotation.y = 0
    const outerFlame = new Mesh(
      new ConeGeometry(0.16, 0.7, 10),
      new MeshBasicMaterial({ color: 0xff9a28, transparent: true, opacity: 0.9 }),
    )
    outerFlame.position.set(x, 0.5, -1.48)
    outerFlame.rotation.x = -Math.PI / 2
    const innerFlame = new Mesh(
      new ConeGeometry(0.09, 0.42, 10),
      new MeshBasicMaterial({ color: 0xfff07a, transparent: true, opacity: 0.95 }),
    )
    innerFlame.position.set(x, 0.5, -1.36)
    innerFlame.rotation.x = -Math.PI / 2
    flames.add(outerFlame, innerFlame)
  }
  flames.visible = false
  chassis.add(flames)

  // Drift sparks behind rear tires
  const sparks = new Group()
  for (const side of [-1, 1]) {
    for (const [ox, oy, oz, r] of [[0, 0.12, 0, 0.08], [side * 0.12, 0.22, -0.14, 0.06], [-side * 0.08, 0.18, -0.22, 0.05]]) {
      const spark = new Mesh(
        new SphereGeometry(r, 8, 6),
        new MeshBasicMaterial({ color: 0xffd84d }),
      )
      spark.position.set(side * 0.7 + ox, oy, -0.82 + oz)
      sparks.add(spark)
    }
  }
  sparks.visible = false
  chassis.add(sparks)

  // Racing bucket seat
  solid(chassis, new RoundedBoxGeometry(0.58, 0.12, 0.52, 2, 0.04), 0x2a3236, 0, 0.48, -0.12, 0.8)
  solid(chassis, new RoundedBoxGeometry(0.54, 0.46, 0.14, 2, 0.05), 0x2a3236, 0, 0.74, -0.36, 0.8)
  solid(chassis, new RoundedBoxGeometry(0.36, 0.16, 0.12, 2, 0.04), palette.trim, 0, 0.96, -0.37, 0.6)

  // Driver character avatar (torso, scarf/collar, animated arms gripping wheel, expressive head + themed helmet/ears)
  const driverBody = new Group()
  driverBody.position.set(0, 0.56, -0.09)
  chassis.add(driverBody)

  solid(driverBody, new RoundedBoxGeometry(0.48, 0.44, 0.36, 2, 0.13), palette.suit, 0, 0.22, 0, 0.65)
  solid(driverBody, new RoundedBoxGeometry(0.24, 0.34, 0.38, 2, 0.06), palette.trim, 0, 0.22, 0.01, 0.55)
  // Racer collar / neck scarf
  const scarf = solid(driverBody, new TorusGeometry(0.18, 0.055, 8, 16), 0xffe47a, 0, 0.44, 0.01, 0.6)
  scarf.rotation.x = Math.PI / 2

  // Arms reaching forward to steering wheel
  const arms = new Group()
  driverBody.add(arms)
  for (const side of [-1, 1]) {
    const arm = new Group()
    arm.position.set(side * 0.25, 0.35, 0.03)
    const sleeve = solid(arm, new CylinderGeometry(0.065, 0.055, 0.34, 10), palette.suit, 0, -0.08, 0.14, 0.65)
    sleeve.rotation.x = 1.15
    solid(arm, new SphereGeometry(0.075, 10, 8), 0xfff3d8, -side * 0.06, -0.14, 0.31, 0.55)
    arms.add(arm)
  }

  // Expressive head + helmet + themed character details
  const driverHead = new Group()
  driverHead.position.set(0, 0.66, 0.02)
  driverBody.add(driverHead)

  // Head & cheeks
  solid(driverHead, new SphereGeometry(0.25, 18, 14), palette.skin, 0, 0, 0, 0.72)
  for (const side of [-1, 1]) {
    // Cheek blush
    solid(driverHead, new SphereGeometry(0.052, 10, 8), 0xf69889, side * 0.145, -0.04, 0.19, 0.75)
    // Eyes (white sclera + dark pupil + shine)
    solid(driverHead, new SphereGeometry(0.044, 10, 8), 0xffffff, side * 0.092, 0.02, 0.218, 0.35)
    solid(driverHead, new SphereGeometry(0.028, 10, 8), 0x21292e, side * 0.092, 0.02, 0.242, 0.25)
    solid(driverHead, new SphereGeometry(0.011, 6, 6), 0xffffff, side * 0.102, 0.032, 0.258, 0.2)
  }
  // Cute nose & happy smile
  solid(driverHead, new SphereGeometry(0.032, 10, 8), palette.id === 'bear' ? 0x452f21 : 0xe3846b, 0, -0.02, 0.248, 0.6)
  const smile = solid(driverHead, new TorusGeometry(0.055, 0.014, 6, 12, Math.PI), 0x8f3e34, 0, -0.08, 0.228, 0.6)
  smile.rotation.z = Math.PI

  // Racing helmet dome + center racing stripe + lifted clear-tinted visor
  solid(driverHead, new SphereGeometry(0.285, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), palette.helmet, 0, 0.02, -0.02, 0.36)
  solid(driverHead, new RoundedBoxGeometry(0.11, 0.12, 0.42, 2, 0.04), palette.trim, 0, 0.24, -0.04, 0.4)
  const visor = new Mesh(
    new RoundedBoxGeometry(0.38, 0.095, 0.12, 2, 0.04),
    paint(0x1f3645, 0.2, 0x3b6c85, 0.25),
  )
  visor.position.set(0, 0.12, 0.21)
  visor.rotation.x = -0.25
  driverHead.add(visor)

  // Character-specific cute ears or hero helmet crest
  if (palette.id === 'fox') {
    for (const side of [-1, 1]) {
      const ear = solid(driverHead, new ConeGeometry(0.095, 0.22, 10), 0xe66a38, side * 0.18, 0.29, -0.03, 0.7)
      ear.rotation.z = -side * 0.28
      const inner = solid(driverHead, new ConeGeometry(0.05, 0.14, 8), 0xfff0cf, side * 0.18, 0.29, 0.01, 0.75)
      inner.rotation.z = -side * 0.28
    }
  } else if (palette.id === 'bunny') {
    for (const side of [-1, 1]) {
      const ear = solid(driverHead, new CylinderGeometry(0.055, 0.068, 0.34, 10), 0xf7e6df, side * 0.13, 0.37, -0.04, 0.75)
      ear.rotation.z = -side * 0.18
      ear.rotation.x = -0.18
      const inner = solid(driverHead, new CylinderGeometry(0.03, 0.038, 0.24, 8), 0xffaeb8, side * 0.13, 0.37, -0.005, 0.75)
      inner.rotation.z = -side * 0.18
      inner.rotation.x = -0.18
    }
  } else if (palette.id === 'bear') {
    for (const side of [-1, 1]) {
      solid(driverHead, new SphereGeometry(0.09, 10, 8), 0x9b643b, side * 0.2, 0.26, -0.02, 0.75)
      solid(driverHead, new SphereGeometry(0.05, 8, 6), 0xf2c599, side * 0.2, 0.26, 0.03, 0.75)
    }
  } else {
    // Hero racer golden wing/star crest on top of helmet + earpods
    solid(driverHead, new RoundedBoxGeometry(0.08, 0.09, 0.24, 2, 0.03), 0xffd24a, 0, 0.31, -0.02, 0.3)
    for (const side of [-1, 1]) {
      solid(driverHead, new CylinderGeometry(0.08, 0.08, 0.06, 10), palette.trim, side * 0.26, 0.02, -0.02, 0.45).rotation.z = Math.PI / 2
    }
  }

  // Tilted steering column + sporty D-shaped wheel
  const steeringCol = new Group()
  steeringCol.position.set(0, 0.68, 0.28)
  steeringCol.rotation.x = -0.58
  chassis.add(steeringCol)
  solid(steeringCol, new CylinderGeometry(0.038, 0.048, 0.28, 8), 0x3b4449, 0, 0, -0.06, 0.6).rotation.x = Math.PI / 2
  const steeringWheel = new Group()
  steeringWheel.position.set(0, 0, 0.04)
  steeringCol.add(steeringWheel)
  solid(steeringWheel, new TorusGeometry(0.16, 0.032, 8, 18), 0x22282c, 0, 0, 0, 0.65)
  solid(steeringWheel, new RoundedBoxGeometry(0.28, 0.042, 0.035, 1, 0.01), palette.trim, 0, -0.02, 0, 0.45)
  solid(steeringWheel, new CylinderGeometry(0.055, 0.055, 0.042, 10), palette.body, 0, 0, 0, 0.45).rotation.x = Math.PI / 2

  // 4 chunky racing tires with deep tread rims & gold/trim hubs
  const frontTireGeo = new CylinderGeometry(0.28, 0.28, 0.22, 18).rotateZ(Math.PI / 2)
  const rearTireGeo = new CylinderGeometry(0.31, 0.31, 0.27, 18).rotateZ(Math.PI / 2)
  const rimGeo = new CylinderGeometry(0.16, 0.16, 0.24, 14).rotateZ(Math.PI / 2)
  const hubGeo = new CylinderGeometry(0.075, 0.075, 0.29, 10).rotateZ(Math.PI / 2)
  const wheels: Mesh[] = []
  const frontSteers: Group[] = []
  for (const [x, y, z, front] of [
    [-0.71, 0.28, 0.66, true],
    [0.71, 0.28, 0.66, true],
    [-0.74, 0.31, -0.62, false],
    [0.74, 0.31, -0.62, false],
  ] as const) {
    const mount = new Group()
    mount.position.set(x, y, z)
    const tire = solid(mount, front ? frontTireGeo : rearTireGeo, 0x262c30, 0, 0, 0, 0.86)
    solid(mount, rimGeo, 0xecf1f2, 0, 0, 0, 0.38)
    solid(mount, hubGeo, palette.trim, 0, 0, 0, 0.4)
    wheels.push(tire)
    if (front) frontSteers.push(mount)
    root.add(mount)
  }

  // Protective star shield bubble
  const shield = new Mesh(
    new SphereGeometry(1.15, 18, 14),
    new MeshBasicMaterial({ color: 0x6ef2ff, transparent: true, opacity: 0.32, wireframe: true }),
  )
  shield.position.y = 0.92
  shield.scale.set(1.18, 0.84, 1.24)
  shield.visible = false
  root.add(shield)

  return { root, chassis, wheels, frontSteers, steeringWheel, driverHead, arms, flames, sparks, shield }
}

export function makeTrackWorld(circuit: Circuit) {
  const group = new Group()

  // Large sunny grass ground
  const meadow = new Mesh(new PlaneGeometry(340, 340).rotateX(-Math.PI / 2), paint(0x7ec564, 0.96))
  meadow.position.y = -0.06
  meadow.receiveShadow = true
  group.add(meadow)

  // Track surface ribbon & alternating CTR red/white curbs
  const n = circuit.samples.length
  const roadVerts: number[] = []
  const roadIdx: number[] = []
  const curbRedVerts: number[] = []
  const curbRedIdx: number[] = []
  const curbWhiteVerts: number[] = []
  const curbWhiteIdx: number[] = []

  const addQuad = (verts: number[], idx: number[], p0: [number, number, number], p1: [number, number, number], p2: [number, number, number], p3: [number, number, number]) => {
    const base = verts.length / 3
    verts.push(...p0, ...p1, ...p2, ...p3)
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
  }

  for (let i = 0; i < n; i++) {
    const a = circuit.samples[i]
    const b = circuit.samples[(i + 1) % n]
    const w = TRACK_HALF_WIDTH
    const cw = w + 0.85

    const aL = a.pos.clone().addScaledVector(a.right, -w)
    const aR = a.pos.clone().addScaledVector(a.right, w)
    const bL = b.pos.clone().addScaledVector(b.right, -w)
    const bR = b.pos.clone().addScaledVector(b.right, w)
    addQuad(roadVerts, roadIdx, [aL.x, 0, aL.z], [aR.x, 0, aR.z], [bL.x, 0, bL.z], [bR.x, 0, bR.z])

    const targetVerts = Math.floor(i / 2) % 2 === 0 ? curbRedVerts : curbWhiteVerts
    const targetIdx = Math.floor(i / 2) % 2 === 0 ? curbRedIdx : curbWhiteIdx
    for (const side of [-1, 1]) {
      const aIn = a.pos.clone().addScaledVector(a.right, side * w)
      const aOut = a.pos.clone().addScaledVector(a.right, side * cw)
      const bIn = b.pos.clone().addScaledVector(b.right, side * w)
      const bOut = b.pos.clone().addScaledVector(b.right, side * cw)
      if (side > 0) addQuad(targetVerts, targetIdx, [aIn.x, 0.02, aIn.z], [aOut.x, 0.02, aOut.z], [bIn.x, 0.02, bIn.z], [bOut.x, 0.02, bOut.z])
      else addQuad(targetVerts, targetIdx, [aOut.x, 0.02, aOut.z], [aIn.x, 0.02, aIn.z], [bOut.x, 0.02, bOut.z], [bIn.x, 0.02, bIn.z])
    }
  }

  const buildMesh = (verts: number[], idx: number[], color: number) => {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(verts, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    const mesh = new Mesh(geo, paint(color, 0.88))
    mesh.receiveShadow = true
    group.add(mesh)
  }
  buildMesh(roadVerts, roadIdx, 0x4b555d)
  buildMesh(curbRedVerts, curbRedIdx, 0xe5584f)
  buildMesh(curbWhiteVerts, curbWhiteIdx, 0xfff5dc)

  // Checkered Finish Arch at s = 0
  const start = sampleAt(circuit, 0)
  const arch = new Group()
  arch.position.copy(start.pos)
  arch.rotation.y = Math.atan2(start.tangent.x, start.tangent.z)
  for (const side of [-1, 1]) {
    solid(arch, new CylinderGeometry(0.32, 0.38, 5.2, 12), 0xfff5dc, side * (TRACK_HALF_WIDTH + 0.5), 2.6, 0)
    solid(arch, new SphereGeometry(0.45, 12, 10), 0xffca54, side * (TRACK_HALF_WIDTH + 0.5), 5.3, 0)
  }
  const checkerTex = makeCanvasTexture(256, (ctx, s) => {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#1e272c' : '#fff7e0'
        ctx.fillRect(c * (s / 8), r * (s / 4), s / 8, s / 4)
      }
    }
  })
  const banner = new Mesh(
    new RoundedBoxGeometry((TRACK_HALF_WIDTH + 0.6) * 2, 1.3, 0.45, 2, 0.08),
    checkerTex ? new MeshStandardMaterial({ map: checkerTex, roughness: 0.65 }) : paint(0xfff5dc),
  )
  banner.position.set(0, 4.7, 0)
  banner.castShadow = true
  arch.add(banner)
  // Finish line strip on road
  const line = new Mesh(
    new PlaneGeometry(TRACK_HALF_WIDTH * 2, 1.8).rotateX(-Math.PI / 2),
    checkerTex ? new MeshStandardMaterial({ map: checkerTex, roughness: 0.85 }) : paint(0xffffff),
  )
  line.position.y = 0.015
  line.receiveShadow = true
  arch.add(line)
  group.add(arch)

  // Scenery trees around track outside curbs
  const trunkGeo = new CylinderGeometry(0.26, 0.38, 2.8, 8)
  const canopyGeo = new ConeGeometry(1.6, 2.8, 8)
  for (let i = 0; i < 36; i++) {
    const s = (i / 36) * circuit.totalLength
    const sample = sampleAt(circuit, s)
    const side = i % 2 === 0 ? 1 : -1
    const dist = TRACK_HALF_WIDTH + 4.5 + (i % 3) * 2.4
    const treePos = sample.pos.clone().addScaledVector(sample.right, side * dist)
    // Skip trees that land too close to another segment of the loop
    if (circuit.samples.some(other => other.pos.distanceToSquared(treePos) < (TRACK_HALF_WIDTH + 2.4) ** 2)) continue
    solid(group, trunkGeo, 0x9b633c, treePos.x, 1.4, treePos.z)
    solid(group, canopyGeo, i % 3 ? 0x4eab6b : 0x67be70, treePos.x, 3.6, treePos.z)
  }

  return group
}

export function makeBoostPad() {
  const group = new Group()
  const tex = makeCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#183744'
    ctx.fillRect(0, 0, s, s)
    ctx.strokeStyle = '#3ef0ff'
    ctx.lineWidth = 14
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const yOff of [0.28, 0.54, 0.8]) {
      ctx.beginPath()
      ctx.moveTo(22, s * yOff)
      ctx.lineTo(s / 2, s * (yOff - 0.16))
      ctx.lineTo(s - 22, s * yOff)
      ctx.stroke()
    }
  })
  const pad = new Mesh(
    new PlaneGeometry(2.3, 3.6).rotateX(-Math.PI / 2),
    tex
      ? new MeshStandardMaterial({ map: tex, emissive: 0x1cb8d4, emissiveIntensity: 0.45, roughness: 0.4 })
      : paint(0x3ef0ff, 0.4, 0x1cb8d4, 0.45),
  )
  pad.position.y = 0.03
  group.add(pad)
  return group
}

export function makeItemCrate() {
  const tex = makeCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#f5a638'
    ctx.fillRect(0, 0, s, s)
    ctx.strokeStyle = '#8b4c1b'
    ctx.lineWidth = 14
    ctx.strokeRect(7, 7, s - 14, s - 14)
    ctx.fillStyle = '#fff9df'
    ctx.font = '900 84px "Lilita One", "Trebuchet MS", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('?', s / 2, s / 2 + 4)
  })
  const mesh = new Mesh(
    new RoundedBoxGeometry(1.18, 1.18, 1.18, 2, 0.1),
    tex ? new MeshStandardMaterial({ map: tex, roughness: 0.55 }) : paint(0xf5a638),
  )
  mesh.castShadow = true
  return mesh
}

export function makeStar() {
  const group = new Group()
  for (const angle of [0, Math.PI / 4]) {
    const piece = new Mesh(
      new RoundedBoxGeometry(0.74, 0.74, 0.24, 2, 0.08),
      paint(0xffd646, 0.4, 0xf2a922, 0.35),
    )
    piece.rotation.z = angle
    piece.castShadow = true
    group.add(piece)
  }
  return group
}

export function makeBanana() {
  const group = new Group()
  solid(group, new CylinderGeometry(0.14, 0.42, 0.48, 8), 0xffe042, 0, 0.24, 0)
  solid(group, new SphereGeometry(0.12, 8, 6), 0x704a25, 0, 0.5, 0)
  return group
}
