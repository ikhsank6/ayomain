import {
  ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { COLOR_INFO, type ColorId, type ShapeId, type ToyBlueprint, type ToyPart } from './shapes'

const solidMaterials = new Map<string, MeshStandardMaterial>()
function solidPaint(color: number, roughness = 0.62, emissive = 0x000000, emissiveIntensity = 0) {
  const key = `${color}:${roughness}:${emissive}:${emissiveIntensity}`
  let mat = solidMaterials.get(key)
  if (!mat) {
    mat = new MeshStandardMaterial({ color, roughness, emissive, emissiveIntensity })
    solidMaterials.set(key, mat)
  }
  return mat
}

function makeGeometry(shape: ShapeId) {
  if (shape === 'kubus') return new RoundedBoxGeometry(1, 1, 1, 3, 0.12)
  if (shape === 'bola') return new SphereGeometry(0.56, 26, 18)
  if (shape === 'kerucut') return new ConeGeometry(0.58, 1.06, 24)
  return new CylinderGeometry(0.5, 0.5, 1.0, 24)
}

export function makeShapeMesh(shape: ShapeId, color: ColorId, ghost = false) {
  const hex = COLOR_INFO[color].hex
  const material = ghost
    ? new MeshStandardMaterial({
      color: hex,
      transparent: true,
      opacity: 0.36,
      roughness: 0.4,
      emissive: hex,
      emissiveIntensity: 0.45,
      depthWrite: false,
    })
    : solidPaint(hex, 0.58)
  const mesh = new Mesh(makeGeometry(shape), material)
  mesh.castShadow = !ghost
  mesh.receiveShadow = !ghost
  return mesh
}

export function shapeBlockChoice(shape: ShapeId, color: ColorId) {
  const group = new Group()
  const tray = new Mesh(new CylinderGeometry(0.7, 0.76, 0.14, 24), solidPaint(0xb67b48, 0.8))
  tray.position.y = 0.07
  tray.castShadow = true
  tray.receiveShadow = true
  group.add(tray)

  const rim = new Mesh(new TorusGeometry(0.66, 0.045, 10, 28), solidPaint(0xf3d49b, 0.76))
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.14
  group.add(rim)

  const piece = makeShapeMesh(shape, color, false)
  piece.position.y = 0.7
  piece.rotation.set(0.14, 0.42, 0)
  piece.scale.setScalar(0.95)
  group.add(piece)

  return { group, piece }
}

export function turntable() {
  const group = new Group()
  const base = new Mesh(new CylinderGeometry(1.48, 1.58, 0.14, 32), solidPaint(0x88532f, 0.85))
  base.position.y = 0.07
  base.castShadow = true
  base.receiveShadow = true
  group.add(base)

  const platter = new Group()
  platter.position.y = 0.14
  const disc = new Mesh(new CylinderGeometry(1.32, 1.38, 0.12, 32), solidPaint(0xefc792, 0.75))
  disc.position.y = 0.06
  disc.castShadow = true
  disc.receiveShadow = true
  platter.add(disc)

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2
    const peg = new Mesh(new SphereGeometry(0.055, 10, 8), solidPaint(0x2c7873, 0.6))
    peg.position.set(Math.cos(angle) * 1.24, 0.11, Math.sin(angle) * 1.24)
    platter.add(peg)
  }

  const mount = new Group()
  mount.position.y = 0.12
  platter.add(mount)
  group.add(platter)

  return { group, platter, mount }
}

function addDecorPart(
  group: Group,
  geo: RoundedBoxGeometry | SphereGeometry | ConeGeometry | CylinderGeometry,
  color: number,
  pos: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
) {
  const mesh = new Mesh(geo, solidPaint(color, 0.65))
  mesh.position.set(...pos)
  mesh.rotation.set(...rot)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function buildFinishingDetails(id: ToyBlueprint['id']) {
  const details = new Group()
  if (id === 'roket') {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      addDecorPart(details, new RoundedBoxGeometry(0.14, 0.44, 0.32, 2, 0.04), 0x4592d6, [Math.sin(a) * 0.44, 0.3, Math.cos(a) * 0.44], [0, a, 0])
    }
    addDecorPart(details, new CylinderGeometry(0.18, 0.18, 0.08, 16), 0xfff5dc, [0, 0.78, 0.33], [Math.PI / 2, 0, 0])
    addDecorPart(details, new CylinderGeometry(0.12, 0.12, 0.1, 16), 0x74bbc9, [0, 0.78, 0.34], [Math.PI / 2, 0, 0])
    addDecorPart(details, new ConeGeometry(0.24, 0.34, 14), 0xff9f35, [0, 0.08, 0], [Math.PI, 0, 0])
  } else if (id === 'rumah') {
    addDecorPart(details, new RoundedBoxGeometry(0.36, 0.52, 0.08, 2, 0.03), 0x7c4c2e, [0, 0.42, 0.54])
    addDecorPart(details, new RoundedBoxGeometry(0.24, 0.24, 0.08, 2, 0.03), 0x74bbc9, [0.54, 0.74, 0], [0, Math.PI / 2, 0])
    addDecorPart(details, new RoundedBoxGeometry(0.24, 0.24, 0.08, 2, 0.03), 0x74bbc9, [-0.54, 0.74, 0], [0, Math.PI / 2, 0])
    addDecorPart(details, new CylinderGeometry(0.1, 0.1, 0.32, 10), 0x8f5934, [0.28, 1.56, -0.1])
  } else if (id === 'kastil') {
    for (const x of [-0.42, 0.42]) {
      addDecorPart(details, new CylinderGeometry(0.16, 0.18, 0.95, 14), 0xeef3ee, [x, 0.62, 0.34])
      addDecorPart(details, new ConeGeometry(0.22, 0.34, 14), 0xe65f52, [x, 1.24, 0.34])
    }
    addDecorPart(details, new RoundedBoxGeometry(0.34, 0.46, 0.08, 2, 0.03), 0x7c4c2e, [0, 0.4, 0.49])
    addDecorPart(details, new CylinderGeometry(0.03, 0.03, 0.45, 8), 0xf4c542, [0, 2.34, 0])
    addDecorPart(details, new RoundedBoxGeometry(0.26, 0.16, 0.04, 1, 0.01), 0xe65f52, [0.13, 2.46, 0])
  } else if (id === 'eskrim') {
    addDecorPart(details, new SphereGeometry(0.12, 14, 10), 0xe65f52, [0, 2.15, 0])
    addDecorPart(details, new CylinderGeometry(0.025, 0.025, 0.14, 8), 0x56a861, [0.04, 2.28, 0], [0, 0, -0.35])
  } else if (id === 'mercusuar') {
    addDecorPart(details, new CylinderGeometry(0.46, 0.48, 0.12, 20), 0xfff5dc, [0, 1.18, 0])
    addDecorPart(details, new CylinderGeometry(0.34, 0.36, 0.18, 18), 0xfff5dc, [0, 0.56, 0])
    addDecorPart(details, new SphereGeometry(0.14, 12, 10), 0xfff3a1, [0, 1.38, 0.24])
  } else if (id === 'robot') {
    for (const side of [-1, 1]) {
      addDecorPart(details, new RoundedBoxGeometry(0.22, 0.52, 0.22, 2, 0.05), 0xe65f52, [side * 0.66, 0.72, 0], [0, 0, side * 0.18])
      addDecorPart(details, new RoundedBoxGeometry(0.26, 0.2, 0.36, 2, 0.05), 0x5c4334, [side * 0.26, 0.1, 0.06])
      addDecorPart(details, new SphereGeometry(0.065, 10, 8), 0x241c18, [side * 0.13, 1.44, 0.23])
    }
    addDecorPart(details, new RoundedBoxGeometry(0.2, 0.06, 0.06, 1, 0.02), 0xe65f52, [0, 1.28, 0.23])
  }
  return details
}

export function toyAssembly(blueprint: ToyBlueprint) {
  const root = new Group()
  const slots = blueprint.parts.map((part: ToyPart) => {
    const ghost = makeShapeMesh(part.shape, part.color, true)
    const solid = makeShapeMesh(part.shape, part.color, false)
    for (const mesh of [ghost, solid]) {
      mesh.position.set(...part.pos)
      mesh.scale.set(...part.scale)
      if (part.flip) mesh.rotation.x = Math.PI
    }
    ghost.visible = false
    solid.visible = false
    root.add(ghost, solid)
    return { part, ghost, solid }
  })

  const details = buildFinishingDetails(blueprint.id)
  details.visible = false
  root.add(details)

  return { root, slots, details }
}

export function animateToy(id: ToyBlueprint['id'], root: Group, t: number, baseScale = 1, baseY = 0) {
  const wave = Math.sin(Math.PI * t)
  root.rotation.set(0, 0, 0)
  root.scale.setScalar(baseScale)
  if (id === 'roket') {
    root.position.y = baseY + wave * 0.65
    root.rotation.y = t * Math.PI * 2
  } else if (id === 'robot') {
    root.position.y = baseY + Math.abs(Math.sin(t * Math.PI * 3)) * 0.25
    root.rotation.z = Math.sin(t * Math.PI * 4) * 0.16 * wave
  } else if (id === 'mercusuar') {
    root.position.y = baseY
    root.rotation.y = t * Math.PI * 2
    root.scale.setScalar(baseScale * (1 + wave * 0.08))
  } else {
    root.position.y = baseY + Math.abs(Math.sin(t * Math.PI * 2)) * 0.26
    root.rotation.y = Math.sin(t * Math.PI * 2) * 0.35 * wave
  }
}
