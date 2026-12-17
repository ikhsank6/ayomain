import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
  Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, RingGeometry, SphereGeometry, Vector3,
} from 'three'
import { makeAnimal } from '../../../../../games/animal-matching/src/models'
import { makeFruitModels } from '../../../../../games/counting-fruits/src/models'
import { fences, fencePostSpacing, fencePostWidth, fishingSpot, lake, places, tractorHome } from './places'
import { isGardenGround, orchardEntrance, orchardField } from './garden'
import { createGardenModels } from './garden-models'
import { isInWorld, worldBounds } from './minimap'
import { createTractor } from './tractor-model'
import { createFishingModels } from './fishing-models'

export { isInWorld }

const colors = {
  cream: 0xffe7b0, trim: 0xfff1cd, wood: 0xac693d, dark: 0x65432d,
  orange: 0xf28b52, red: 0xda6851, glass: 0x74bbc9, purple: 0x8273bc, stone: 0xc2cbc4, path: 0xf2cb86,
}

type Point = [number, number]
type Hue = number

function random(seed: number) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function terrainHeight(x: number, z: number) {
  const distance = Math.max(worldBounds.minX - x, x - worldBounds.maxX, worldBounds.minZ - z, z - worldBounds.maxZ)
  const skirt = Math.min(1, Math.max(0, (distance - 1.7) / 10))
  return skirt * (2.35 + Math.sin(x * 0.22) * 0.95 + Math.cos(z * 0.39) * 0.85)
}

export function createWorld() {
  const world = new Group()
  const buildings: Group[] = []
  const butterflies: Group[] = []
  const rng = random(551)
  const materials = new Map<Hue, MeshStandardMaterial>()
  const cube = new BoxGeometry(1, 1, 1)
  const sphere = new SphereGeometry(1, 14, 9)
  const stone = new IcosahedronGeometry(1, 0)
  const cylinder = new CylinderGeometry(1, 1, 1, 12)
  const log = new CylinderGeometry(0.68, 1, 1, 8)
  const cone = new ConeGeometry(1, 1, 9)
  const wheel = new CylinderGeometry(1, 1, 1, 16)
  const disk = new CircleGeometry(1, 32).rotateX(-Math.PI / 2)
  const ground = new MeshBasicMaterial({ color: 0x496c39, transparent: true, opacity: 0.21, depthWrite: false })

  function material(color: Hue) {
    if (!materials.has(color)) materials.set(color, new MeshStandardMaterial({ color, roughness: 0.87 }))
    return materials.get(color)!
  }

  function piece(
    group: Group, geometry: BoxGeometry | SphereGeometry | CylinderGeometry | ConeGeometry | IcosahedronGeometry,
    color: Hue, x: number, y: number, z: number, width: number, height: number, depth: number,
  ) {
    const mesh = new Mesh(geometry, material(color))
    mesh.position.set(x, y, z)
    mesh.scale.set(width, height, depth)
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }

  function box(group: Group, color: Hue, x: number, y: number, z: number, w: number, h: number, d: number) {
    return piece(group, cube, color, x, y, z, w, h, d)
  }

  function ball(group: Group, color: Hue, x: number, y: number, z: number, w: number, h = w, d = w) {
    return piece(group, sphere, color, x, y, z, w, h, d)
  }

  function pad(group: Group, color: Hue, x: number, z: number, w: number, d = w, y = 0.026) {
    const mesh = new Mesh(disk, material(color))
    mesh.position.set(x, y, z)
    mesh.scale.set(w, 1, d)
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }

  const terrain = new PlaneGeometry(138, 138, 94, 94).rotateX(-Math.PI / 2)
  const position = terrain.attributes.position
  const groundColors: number[] = []
  const grass = new Color(0x9ad269)
  const shaded = new Color(0x6aba73)
  const patch = new Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    position.setY(i, terrainHeight(x, z) - 0.018)
    const stripe = Math.sin(x * 0.39 + z * 0.12) * Math.cos(z * 0.53 - x * 0.15)
    const detail = Math.sin(x * 1.9 + z * 0.84) * Math.cos(z * 1.46)
    patch.copy(grass).lerp(shaded, 0.22 + stripe * 0.16 + detail * 0.035)
    groundColors.push(patch.r, patch.g, patch.b)
  }
  terrain.setAttribute('color', new Float32BufferAttribute(groundColors, 3))
  terrain.computeVertexNormals()
  const field = new Mesh(terrain, new MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
  field.receiveShadow = true
  world.add(field)

  function ribbon(points: Point[], color: Hue, width: number, y: number, group = world) {
    const curve = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, y, z)))
    const vertices: number[] = []
    const indices: number[] = []
    const steps = Math.max(16, points.length * 9)
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const point = curve.getPoint(t)
      const tangent = curve.getTangent(t)
      const edge = width * (0.91 + 0.09 * Math.cos(t * Math.PI * 4))
      const left = point.x + tangent.z * edge
      const right = point.x - tangent.z * edge
      const near = point.z - tangent.x * edge
      const far = point.z + tangent.x * edge
      vertices.push(left, y + terrainHeight(left, near), near, right, y + terrainHeight(right, far), far)
      if (i < steps) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const mesh = new Mesh(geometry, material(color))
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }

  ribbon([[-24, 0.3], [-17, 0.05], [-12, 1.4], [-7.6, 1.55], [-6.25, 2.05], [-4, 2.7], [-1.3, 2], [0.8, 1.75], [3.8, 2.7], [6.55, 2.8], [8.6, 2.7], [13.7, 4.65], [19, 5.8], [24, 5.2]], colors.path, 0.82, 0.018)
  ribbon([[0.5, -2.65], [0.65, -1.6], [0.8, -0.2], [0.8, 2.05], [0.15, 4.4], [-0.3, 6.7], [0.65, 9.1], [2.4, 11.9], [2.3, 17], [3.7, 23], [6.5, 24], [11.45, 23.75]], colors.path, 0.84, 0.019)
  ribbon([[-10.65, 1.4], [-10.2, -1.75], [-8.35, -5.2], [-5.6, -7.3], [-2.65, -8.2], [2.95, -8.75], [6.6, -7.3], [9.15, -5.65], [11.9, -4.25]], 0xe5cb84, 0.56, 0.02)
  pad(world, colors.path, 0.83, 1.92, 1.38, 1.0, 0.022)
  ribbon([[-0.24, 6.95], [1.24, 7.07], [3.5, 7.13], [6.0, 7.03], [8.9, 6.98]], 0xe5c88c, 0.4, 0.021)
  ribbon([[8.6, 6.99], [10.4, 7.25], [11.48, 8.65], [11.45, 12.6], [11.4, 20.2], [11.85, 22.95], [14.25, 23.8], [20.8, 23.8], [23.7, 23.25], [25, 21.1], [24.75, 15.2], [24.6, 10.75], [22.6, 8.8], [19.95, 8.2], [18.15, 5.6]], 0xe5c88c, 0.83, 0.019)
  ribbon([[11.4, 17.25], [14.0, 17.25], [19.85, 17.25], [24.8, 17.25]], 0xe5c88c, 0.45, 0.019)
  ribbon([[0.65, 9.1], [-1.5, 12.2], [-4.2, 13.8], [-6.5, 14.6]], colors.path, 0.72, 0.019)
  ribbon([[19.0, 5.8], [19.0, 4.4]], colors.path, 0.7, 0.019)
  ribbon([[-17.4, 0.2], [-18.8, 1.8]], colors.path, 0.72, 0.019)
  ribbon([[2.55, 19.5], [1.52, 19.8], [0.1, 19.86], [-1.05, 19.55]], colors.path, 0.56, 0.019)
  ribbon([[-6.5, 14.6], [-9.8, 15.2], [-12.3, 17.2], [-14.25, 18.3], [fishingSpot.x, fishingSpot.z]], colors.path, 0.63, 0.019)
  pad(world, 0xd5c68a, tractorHome.x, tractorHome.z, 1.36, 1.52, 0.022)
  box(world, 0x8eba60, orchardField.x + orchardField.width / 2, -0.014, orchardField.z + orchardField.depth / 2, orchardField.width, 0.04, orchardField.depth)
  for (const x of [13, 15, 17, 19, 21]) {
    box(world, 0x95bf64, x, 0.007, 17, 1.05, 0.002, 10.9).castShadow = false
  }
  const garden = createGardenModels()
  const tractor = createTractor()
  const fishing = createFishingModels()
  world.add(garden.root, tractor.root, fishing.root)

  pad(world, 0xd7c695, lake.x, lake.z, lake.radiusX + 0.32, lake.radiusZ + 0.31, 0.024)
  pad(world, 0x63c9c6, lake.x, lake.z, lake.radiusX, lake.radiusZ, 0.032)
  pad(world, 0x389eb5, lake.x - 0.28, lake.z - 0.14, lake.radiusX - 0.51, lake.radiusZ - 0.42, 0.039)
  for (const [x, z, size] of [[-2.7, -0.6, 0.57], [-1.2, -1.8, 0.69], [1.1, -0.95, 0.8], [2.65, 0.44, 0.48], [-1.65, 1.37, 0.49], [0.85, 1.3, 0.55]]) {
    pad(world, 0x8ad6d5, lake.x + x, lake.z + z, size, 0.029, 0.043)
    pad(world, 0x61bdc7, lake.x + x + size * 0.38, lake.z + z + 0.17, size * 0.68, 0.021, 0.043)
  }
  for (const [x, z, size] of [[-3.9, -0.65, 0.22], [-3.51, -0.83, 0.29], [-3.62, -0.37, 0.2], [2.98, 1.6, 0.24], [3.35, 1.37, 0.18]]) {
    pad(world, 0x4d985e, lake.x + x, lake.z + z, size, size * 0.76, 0.057)
  }
  for (const angle of [0.46, 1.15, 2.05, 2.73, 3.65, 4.58, 5.55]) {
    const x = lake.x + Math.cos(angle) * (lake.radiusX + 0.18)
    const z = lake.z + Math.sin(angle) * (lake.radiusZ + 0.19)
    for (const offset of [-0.17, 0.12, 0.29]) {
      const height = 0.38 + Math.abs(offset) * 0.51
      piece(world, log, 0x718f43, x + offset, height / 2, z + offset * 0.44, 0.029, height, 0.027).rotation.z = offset * 1.42
      ball(world, 0x8d5e3e, x + offset * 0.71, height - 0.018, z + offset * 0.44, 0.045, 0.105, 0.042).rotation.z = offset * 1.42
    }
  }
  for (let i = -3; i <= 3; i++) {
    box(world, i % 2 ? 0xc18a52 : 0xd09b61, fishingSpot.x, 0.083, fishingSpot.z + i * 0.265, 1.72, 0.12, 0.25)
  }
  for (const x of [-0.83, 0.83]) {
    for (const z of [-0.97, 0.86]) {
      piece(world, log, colors.dark, fishingSpot.x + x, 0.15, fishingSpot.z + z, 0.09, 0.35, 0.09)
    }
  }

  const entranceRing = new RingGeometry(0.6, 0.77, 40).rotateX(-Math.PI / 2)
  const entrances = places.map(({ entrance: [x, z] }, index) => {
    const material = new MeshBasicMaterial({
      color: [0xe47c37, 0x488e56, 0x8b68c6, 0x2c9c94, 0x4592d6, 0xe5584f, 0xb95a82][index], transparent: true, opacity: 0.75, depthWrite: false,
    })
    const ring = new Mesh(entranceRing, material)
    ring.position.set(x, 0.035, z)
    world.add(ring)
    return ring
  })

  function tree(x: number, z: number, size: number, style = 0) {
    if (isGardenGround(x, z)) return
    const group = new Group()
    pad(group, 0x75ae58, 0, 0, 0.8, 0.63)
    piece(group, log, 0xaa7341, 0, 0.65, 0, 0.18, 1.3, 0.18)
    if (style === 2) {
      for (let i = 0; i < 3; i++) piece(group, cone, [0x4eaa70, 0x58b47a, 0x77c784][i], 0, 1.06 + 0.48 * i, 0, 0.94 - i * 0.21, 1.33, 0.94 - i * 0.21)
    } else {
      const shades = style ? [0x69b969, 0x8bcf70, 0xaad97c] : [0x4fac68, 0x69bf75, 0x8ed088]
      ball(group, shades[0], -0.42, 1.45, 0, 0.7, 0.72, 0.69)
      ball(group, shades[1], 0.39, 1.65, 0.08, 0.68, 0.78, 0.62)
      ball(group, shades[2], -0.13, 2.06, -0.14, 0.65, 0.66, 0.59)
      if (style) {
        for (const [fx, fy, fz] of [[-0.5, 1.57, 0.54], [0.62, 1.86, 0.55], [0.04, 2.23, 0.34]]) {
          ball(group, 0xff9559, fx, fy, fz, 0.125)
        }
      }
    }
    group.position.set(x, terrainHeight(x, z), z)
    group.scale.setScalar(size)
    world.add(group)
  }

  for (const [x, z, size, style] of [
    [-10.25, -2.5, 1.15, 1], [-9, -4.6, 0.78, 2], [-6.5, -5.0, 0.9, 1], [-4.5, -5.9, 1, 2],
    [-2.9, -6.65, 0.83, 2], [3.25, -5.85, 1.1, 0], [5.4, -5.1, 0.85, 2], [7.8, -4.2, 0.9, 0],
    [9.8, -3.0, 1, 2], [11.3, 0.1, 0.8, 0], [10.65, 2.9, 0.7, 2], [8.1, 5.0, 0.83, 0],
    [4.9, 5.95, 1.05, 2], [2.2, 7.05, 0.78, 0], [-2.6, 6.15, 0.84, 1], [-4.75, 5.15, 0.93, 0],
    [-8.0, 4.45, 0.85, 1], [-10.65, 2.35, 0.95, 0], [-11.45, 0.6, 0.54, 2],
  ]) tree(x, z, size, style)

  for (const [x, z, scale, style] of [
    [-13, -1.0, 1.14, 1], [-15.3, -2.75, 1.2, 1], [-16.0, 3.1, 1.06, 1], [-12.2, 4.7, 1.19, 1],
    [-16.2, -6, 1.38, 2], [-13,-7.7, 1.05, 2], [-8.9, -8.9, 1.35, 2], [-5.6, -9.45, 1.62, 2],
    [-2.7, -10.1, 1.23, 0], [0.4,-9.95, 1.42, 2], [3.7,-10.5, 1.2, 0], [6.4,-9.35, 1.3, 2],
    [10.2,-8.3, 1.39, 2], [12.8,-6.9, 1.12, 0], [15.1,-5.1, 1.3, 2], [16.1,0.4, 1.14, 2],
    [15.4,7.3, 1.34, 0], [12.65,7.7, 1.09, 2], [9.8,8.6, 1.05, 2], [11.35,9.1, 1.1, 0],
    [-3.1,8.95, 1.16, 1], [-5.6,8.1, 1.05, 0], [-8.8,9.85, 1.25, 2], [-14.45,8.65, 1.1, 2],
  ]) tree(x, z, scale, style)

  for (const [x, z, scale, style] of [
    [-21, -10, 1.48, 2], [-23, -4.3, 1.44, 0], [-22, 5.7, 1.3, 1], [-20.8, 11.6, 1.5, 2],
    [-19.7, 17.6, 1.44, 0], [-13.2, 19.55, 1.2, 1], [-9.8, 21.2, 1.36, 1], [-6.5, 22.8, 1.24, 2],
    [-3.9, 19.95, 1.4, 2], [5.8, 19.5, 1.38, 0], [8.5, 22.2, 1.27, 1], [7.65, 15, 1.35, 0],
    [16.8, 25.5, 1.23, 2], [21.7, 25.2, 1.46, 1], [26.4, 24.1, 1.37, 0], [28.2, 19.8, 1.53, 2],
    [27.4, 13.2, 1.26, 1], [28.4, 4.7, 1.43, 0], [26.2, 2.2, 1.5, 2], [24.1, -2.4, 1.34, 2],
    [20.85, 4.7, 1.2, 1], [18.6, 8.8, 1.03, 1], [15.9, 9.55, 0.88, 2], [24.0, 7.25, 1.18, 0],
    [23.6, 20.9, 1.13, 2], [22.9, 14.2, 1.08, 2],
  ]) tree(x, z, scale, style)

  for (let i = 0; i < 27; i++) {
    const x = (i - 13) * 2.08
    tree(x, -13.4 - rng() * 5, 1.12 + rng() * 0.8, i % 3 === 0 ? 0 : 2)
  }

  for (const [x, z, scale] of [[-1.9, 7.0, 0.86], [2.25, 5.45, 0.7], [4.2, 3.55, 0.66], [-3.65, 3.65, 0.74], [10.5, 1.8, 0.72], [-9.4, 4.28, 0.64]]) {
    if (isGardenGround(x, z)) continue
    pad(world, 0x90c56b, x, z, scale, scale * 0.49, 0.025)
    for (let i = 0; i < 7; i++) {
      const left = x + (rng() - 0.5) * scale * 1.7
      const front = z + (rng() - 0.5) * scale * 0.8
      const height = 0.13 + rng() * 0.1
      piece(world, log, 0x75a25d, left, height / 2, front, 0.023, height, 0.023)
      ball(world, [0xffd36c, 0xfff0ca, 0xf6a6af, 0xc9a4e2][i % 4], left, height, front, 0.07, 0.052, 0.067)
    }
  }

  for (let i = 0; i < 66; i++) {
    const angle = rng() * Math.PI * 2
    const distance = 0.33 + rng() * 0.63
    const x = Math.cos(angle) * 13.1 * distance
    const z = Math.sin(angle) * 8.6 * distance
    if (isGardenGround(x, z) || Math.abs(x) < 1.4 || Math.abs(z - 2.3) < 1.4 || places.some(place => Math.abs(x - place.x) < 2.8 && Math.abs(z - place.z) < 2.4)) continue
    const size = 0.13 + rng() * 0.18
    if (i % 4 === 0) {
      const rock = piece(world, stone, i % 3 ? colors.stone : 0xa5ae8d, x, size * 0.45, z, size, size * 0.72, size * 0.85)
      rock.rotation.y = angle
    } else if (i % 4 === 1) {
      ball(world, 0x69a955, x, size * 0.62, z, size * 1.5, size * 0.82, size * 0.9)
      ball(world, 0x88bd61, x + size, size * 0.52, z + size * 0.44, size, size * 0.68, size)
    } else {
      for (let n = 0; n < 3; n++) {
        const dx = (rng() - 0.5) * 0.42
        const dz = (rng() - 0.5) * 0.42
        ball(world, [0xffe583, 0xfff8d8, 0xffacaa, 0xbda2e4][i % 4], x + dx, 0.09, z + dz, 0.076, 0.065, 0.075)
      }
    }
  }

  function roof(group: Group, color: Hue, w: number, d: number, y: number, rise: number) {
    const geometry = new BufferGeometry()
    const x = w / 2
    const z = d / 2
    geometry.setAttribute('position', new Float32BufferAttribute([
      -x, y, z, x, y, z, 0, y + rise, z, -x, y, -z, x, y, -z, 0, y + rise, -z,
    ], 3))
    geometry.setIndex([0, 1, 2, 4, 3, 5, 0, 2, 5, 0, 5, 3, 2, 1, 4, 2, 4, 5])
    geometry.computeVertexNormals()
    const mesh = new Mesh(geometry, material(color))
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    const slope = Math.hypot(w / 2, rise)
    for (const side of [-1, 1]) {
      const edge = box(group, colors.trim, side * w / 4, y + rise / 2, z + 0.015, slope + 0.12, 0.12, 0.13)
      edge.rotation.z = -side * Math.atan2(rise, w / 2)
    }
    box(group, color, 0, y + rise + 0.02, 0, 0.12, 0.12, d + 0.1)
  }

  function window(group: Group, x: number, y: number, z: number, frame = colors.trim) {
    box(group, frame, x, y, z, 0.72, 0.72, 0.11)
    box(group, colors.glass, x, y, z + 0.062, 0.51, 0.51, 0.03)
    box(group, frame, x, y, z + 0.09, 0.052, 0.54, 0.03)
    box(group, frame, x, y, z + 0.09, 0.54, 0.052, 0.03)
    box(group, frame, x, y - 0.37, z + 0.14, 0.83, 0.12, 0.22)
  }

  for (const { x, z, spans, axis } of fences) {
    const line = new Group()
    line.position.set(x, 0, z)
    line.rotation.y = axis === 'z' ? -Math.PI / 2 : 0
    const length = spans * fencePostSpacing
    for (let i = 0; i <= spans; i++) {
      const offset = i * fencePostSpacing
      box(line, colors.cream, offset, 0.32, 0, fencePostWidth, 0.64, fencePostWidth)
      piece(line, cone, colors.cream, offset, 0.66, 0, 0.11, 0.16, 0.11)
    }
    for (const y of [0.22, 0.44]) box(line, 0xe7bd86, length / 2, y, 0, length, 0.11, 0.09)
    world.add(line)
  }
  const orchardSign = new Group()
  orchardSign.position.set(orchardEntrance.x + 0.3, 0, orchardEntrance.z + 2.25)
  box(orchardSign, colors.dark, 0, 0.54, 0, 0.11, 1.08, 0.11)
  box(orchardSign, colors.wood, 0, 1.08, 0, 0.79, 0.48, 0.11)
  box(orchardSign, colors.trim, 0, 1.08, 0.061, 0.65, 0.33, 0.024)
  box(orchardSign, colors.dark, 0, 1.07, 0.082, 0.064, 0.27, 0.014).rotation.z = -0.19
  for (const side of [-1, 1]) ball(orchardSign, 0x4d8b48, side * 0.112, 1.18, 0.084, 0.145, 0.044, 0.019).rotation.z = -side * 0.23
  world.add(orchardSign)

  const market = new Group()
  pad(market, 0xe5ba77, 0, 0.18, 2.59, 2.03)
  box(market, 0xd8a06e, 0, 0.16, 0, 4.3, 0.29, 2.87)
  box(market, 0xffe6a8, 0, 1.07, -0.54, 3.62, 1.85, 1.49)
  box(market, colors.wood, 0, 1.0, 0.6, 3.26, 0.93, 0.31)
  box(market, 0xe8b072, 0, 1.48, 0.74, 3.66, 0.14, 0.96)
  box(market, colors.dark, 0, 1.77, 0.22, 2.97, 0.65, 0.065)
  for (const x of [-1.73, 1.73]) for (const z of [-1, 1.12]) box(market, colors.wood, x, 1.61, z, 0.19, 2.55, 0.19)
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.454
    const shade = i % 2 ? colors.trim : colors.orange
    box(market, shade, x, 2.89, -0.38, 0.452, 0.12, 1.9).rotation.x = 0.14
    box(market, shade, x, 2.66, 0.93, 0.452, 0.12, 1.05).rotation.x = 0.29
    ball(market, shade, x, 2.49, 1.43, 0.226, 0.14, 0.072)
  }
  const fruits = Object.values(makeFruitModels())
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.07
    box(market, 0xb67b4b, x, 1.57, 0.82, 0.83, 0.15, 0.58)
    for (let n = 0; n < 3; n++) {
      const fruit = fruits[i].clone()
      fruit.position.set(x + (n - 1) * 0.25, 1.69 + (n % 2) * 0.03, 0.82)
      fruit.scale.setScalar(0.52)
      fruit.rotation.y = n * 0.8
      market.add(fruit)
    }
  }
  for (const x of [-2.24, 2.22]) {
    box(market, 0xd69958, x, 0.34, 1.19, 0.78, 0.6, 0.66)
    for (let count = 0; count < 4; count++) ball(market, count % 2 ? 0xf2ca54 : 0xf4974a, x + (rng() - 0.5) * 0.48, 0.67 + rng() * 0.1, 1.19 + (rng() - 0.5) * 0.38, 0.16)
  }
  market.rotation.y = 0.28

  const farm = new Group()
  pad(farm, 0x9dca68, 0, 0.08, 3.34, 2.83)
  box(farm, 0xebe0aa, 0, 0.127, 0, 3.82, 0.25, 2.83)
  box(farm, colors.red, 0, 1.14, -0.22, 3.48, 2.06, 2.24)
  for (const x of [-1.62, 1.62]) box(farm, colors.trim, x, 1.16, 0.95, 0.15, 2.06, 0.11)
  for (const x of [-1.37, -1.02, 1.02, 1.37]) box(farm, 0xc45747, x, 1.12, 0.916, 0.035, 1.92, 0.03)
  roof(farm, 0xac5249, 4.04, 2.91, 2.17, 1.25)
  box(farm, 0xffebb5, 0, 0.96, 0.968, 1.49, 1.72, 0.12)
  box(farm, 0x92564a, 0, 0.94, 1.04, 1.27, 1.57, 0.06)
  box(farm, colors.trim, 0, 0.94, 1.082, 1.53, 0.085, 0.05).rotation.z = 0.78
  box(farm, colors.trim, 0, 0.94, 1.082, 1.53, 0.085, 0.05).rotation.z = -0.78
  window(farm, 0, 2.42, 1.25)
  for (const [id, x, z, scale] of [['sapi', -2.34, 0.95, 0.57], ['ayam', 2.48, 1.28, 0.5], ['bebek', 3.06, 0.61, 0.44]] as const) {
    const animal = makeAnimal(id)
    animal.position.set(x, 0, z)
    animal.scale.setScalar(scale)
    animal.rotation.y = 0.44
    farm.add(animal)
  }
  for (const x of [2.35, 2.86]) piece(farm, cylinder, 0xe8b75c, x, 0.36, -0.67, 0.37, 0.48, 0.37).rotation.z = Math.PI / 2
  farm.rotation.y = -0.1

  const station = new Group()
  pad(station, 0xdad4a2, 0.03, 0.64, 2.97, 2.63)
  box(station, 0xe5bc8c, 0, 0.14, 0.22, 4.68, 0.23, 3.12)
  box(station, 0xffdfaa, 0, 1.08, -0.38, 3.97, 1.92, 1.86)
  roof(station, colors.purple, 4.55, 2.43, 2.02, 1.08)
  box(station, 0x68598f, 0, 0.87, 0.57, 0.87, 1.49, 0.145)
  for (const x of [-1.23, 1.23]) {
    window(station, x, 1.18, 0.58)
    box(station, 0xc6b1e3, x * 1.59, 1.08, 0.615, 0.16, 1.99, 0.15)
  }
  box(station, 0xe8ba6e, 0, 0.292, 1.45, 4.53, 0.16, 0.45)
  const clock = piece(station, cylinder, colors.trim, 0, 2.35, 0.884, 0.28, 0.09, 0.28)
  clock.rotation.x = Math.PI / 2
  box(station, colors.dark, -0.04, 2.39, 0.943, 0.034, 0.13, 0.028).rotation.z = 0.57
  box(station, colors.dark, 0.061, 2.337, 0.943, 0.11, 0.026, 0.028)
  for (let i = 0; i < 13; i++) box(station, colors.wood, (i - 6) * 0.39, 0.07, 2.0, 0.21, 0.12, 1.18)
  for (const side of [-0.37, 0.37]) box(station, 0x767f7a, 0, 0.151, 2.0 + side, 5.18, 0.073, 0.079)
  for (const [x, body] of [[-1.39, 0xde7762], [-0.04, 0xedbe56], [1.48, 0x69b9aa]]) {
    box(station, 0x715847, x, 0.67, 2.0, 1.24, 0.14, 0.69)
    box(station, body, x, 0.9, 2.0, 1.14, 0.46, 0.68)
    for (const dx of [-0.36, 0.36]) for (const z of [1.61, 2.39]) {
      piece(station, wheel, colors.dark, x + dx, 0.44, z, 0.224, 0.132, 0.224).rotation.x = Math.PI / 2
      piece(station, wheel, 0xf8d39e, x + dx, 0.44, z + (z > 2 ? 0.075 : -0.075), 0.092, 0.031, 0.092).rotation.x = Math.PI / 2
    }
  }
  box(station, 0x6ebdae, 1.2, 1.18, 2, 0.55, 0.75, 0.7)
  box(station, 0xfbe4ae, 1.2, 1.58, 2, 0.75, 0.12, 0.84)
  box(station, colors.glass, 1.18, 1.27, 2.357, 0.27, 0.25, 0.038)
  piece(station, cylinder, 0xf8ce76, 1.87, 1.21, 2, 0.112, 0.51, 0.112)
  piece(station, cylinder, colors.dark, 1.87, 1.48, 2, 0.17, 0.1, 0.17)
  station.rotation.y = -0.2

  const mosque = new Group()
  pad(mosque, 0xe8d09a, 0, 0.48, 3.05, 2.38)
  // Terrace & front entrance steps
  box(mosque, 0xead49d, 0, 0.14, 0.1, 4.2, 0.28, 3.1)
  box(mosque, 0xf6e6be, 0, 0.08, 1.78, 1.75, 0.16, 0.45)
  // Main prayer hall & teal corner columns
  box(mosque, 0xfff5dc, 0, 1.08, -0.32, 3.2, 1.72, 1.98)
  for (const x of [-1.52, 1.52]) {
    box(mosque, 0x2c7873, x, 1.1, 0.69, 0.22, 1.78, 0.22)
    // Serambi porch pillars & railings
    box(mosque, 0x2c7873, x, 1.04, 1.44, 0.18, 1.64, 0.18)
    box(mosque, 0xac693d, x * 0.72, 0.56, 1.44, 0.92, 0.1, 0.1)
  }
  // Serambi canopy roof
  box(mosque, 0x3b8e85, 0, 1.88, 1.08, 3.46, 0.16, 0.94)
  box(mosque, 0xe8b658, 0, 1.96, 1.08, 3.54, 0.07, 1.0)

  // Arched mosque entrance door & side windows
  box(mosque, 0x2c7873, 0, 0.96, 0.69, 1.12, 1.48, 0.14)
  box(mosque, 0x65432d, 0, 0.88, 0.73, 0.86, 1.32, 0.1)
  box(mosque, 0xe8b658, 0, 1.56, 0.75, 0.98, 0.16, 0.09)
  for (const side of [-1, 1]) {
    window(mosque, side * 1.02, 1.1, 0.69)
    // Courtyard lanterns flanking steps
    piece(mosque, cylinder, colors.dark, side * 1.25, 0.48, 1.88, 0.07, 0.76, 0.07)
    box(mosque, 0xffe583, side * 1.25, 0.94, 1.88, 0.25, 0.28, 0.25)
    piece(mosque, cone, 0x2c7873, side * 1.25, 1.16, 1.88, 0.24, 0.2, 0.24)
  }

  // Traditional bedug drum on the left serambi porch
  for (const dx of [-0.26, 0.26]) box(mosque, colors.dark, -1.08 + dx, 0.52, 1.06, 0.08, 0.5, 0.28)
  const bedug = piece(mosque, cylinder, 0x9b5a34, -1.08, 0.64, 1.06, 0.2, 0.48, 0.2)
  bedug.rotation.z = Math.PI / 2

  // Two-tier Nusantara pyramid roof + onion dome (kubah) + golden crescent finial
  box(mosque, 0x2c7873, 0, 2.04, -0.32, 3.66, 0.18, 2.42)
  box(mosque, 0xfff1cd, 0, 2.15, -0.32, 3.74, 0.06, 2.5)
  piece(mosque, cone, 0x2c7873, 0, 2.48, -0.32, 2.22, 0.74, 2.22).rotation.y = Math.PI / 4
  piece(mosque, cylinder, 0xe8b658, 0, 2.74, -0.32, 0.72, 0.22, 0.72)
  ball(mosque, 0x3b8e85, 0, 3.12, -0.32, 0.76, 0.64, 0.76)
  piece(mosque, cone, 0x3b8e85, 0, 3.72, -0.32, 0.36, 0.42, 0.36)
  piece(mosque, cylinder, 0xffd257, 0, 4.02, -0.32, 0.045, 0.34, 0.045)
  ball(mosque, 0xffd257, 0, 4.22, -0.32, 0.14, 0.16, 0.08)

  // Slim side minaret tower (menara) on the right
  box(mosque, 0xfff5dc, 1.98, 1.56, -0.35, 0.68, 2.76, 0.68)
  box(mosque, 0xe8b658, 1.98, 2.52, -0.35, 0.88, 0.14, 0.88)
  box(mosque, 0x2c7873, 1.98, 2.94, -0.35, 0.74, 0.12, 0.74)
  ball(mosque, 0x3b8e85, 1.98, 3.22, -0.35, 0.36, 0.34, 0.36)
  piece(mosque, cylinder, 0xffd257, 1.98, 3.64, -0.35, 0.035, 0.26, 0.035)
  mosque.rotation.y = 0.14

  const workshop = new Group()
  pad(workshop, 0xe8c78d, 0, 0.4, 2.95, 2.25)
  box(workshop, 0xc98a55, 0, 0.14, 0.08, 4.15, 0.28, 2.85)
  box(workshop, 0xf2c98a, 0, 1.08, -0.25, 3.45, 1.78, 2.02)
  roof(workshop, 0x4592d6, 4.02, 2.55, 1.98, 1.18)
  box(workshop, 0x88532f, -1.1, 2.56, -0.6, 0.46, 0.88, 0.46)
  box(workshop, 0x65432d, 0, 0.88, 0.78, 0.88, 1.4, 0.12)
  for (const x of [-1.05, 1.05]) window(workshop, x, 1.12, 0.78)
  window(workshop, 0, 2.38, 1.05)
  // Giant colorful wooden toy blocks displayed out front
  box(workshop, 0xe65f52, -1.55, 0.52, 1.15, 0.52, 0.52, 0.52)
  piece(workshop, cone, 0xf4c542, -1.55, 1.02, 1.15, 0.34, 0.52, 0.34)
  ball(workshop, 0x4592d6, 1.38, 0.52, 1.15, 0.28)
  piece(workshop, cylinder, 0x56a861, 1.78, 0.46, 1.25, 0.22, 0.48, 0.22)
  workshop.rotation.y = 0.22

  const paddock = new Group()
  pad(paddock, 0x4b555d, 0, 0.22, 3.1, 2.25)
  box(paddock, 0x4b555d, 0, 0.06, 0.1, 4.2, 0.12, 2.95)
  for (let i = 0; i < 6; i++) {
    const z = -1.12 + i * 0.49
    const curbColor = i % 2 === 0 ? 0xe5584f : 0xfff5dc
    for (const x of [-1.96, 1.96]) box(paddock, curbColor, x, 0.13, z, 0.28, 0.1, 0.45)
  }
  for (const x of [-1.52, 1.52]) {
    box(paddock, 0xfff5dc, x, 1.1, -0.45, 0.3, 2.08, 0.3)
    ball(paddock, 0xffd24a, x, 2.28, -0.45, 0.22)
  }
  box(paddock, 0xe5584f, 0, 1.98, -0.45, 3.44, 0.52, 0.34)
  for (let i = 0; i < 7; i++) {
    box(paddock, i % 2 === 0 ? 0x1e272c : 0xfff5dc, -1.2 + i * 0.4, 1.98, -0.26, 0.36, 0.3, 0.06)
  }
  // Parked mini go-kart matching Balap Kart style
  box(paddock, 0x323b40, 0, 0.24, 1.38, 1.06, 0.13, 0.22)
  box(paddock, 0x35b95a, 0, 0.34, 0.72, 0.9, 0.22, 1.38)
  box(paddock, 0x35b95a, 0, 0.44, 1.02, 0.72, 0.2, 0.72)
  box(paddock, 0xffd24a, 0, 0.55, 1.02, 0.36, 0.06, 0.62)
  for (const hx of [-0.3, 0.3]) ball(paddock, 0xfff3c4, hx, 0.42, 1.39, 0.075)
  // Seat, tilted steering wheel & rear spoiler
  box(paddock, 0x262e33, 0, 0.52, 0.44, 0.52, 0.32, 0.14)
  box(paddock, 0xffd24a, 0, 0.7, 0.43, 0.34, 0.12, 0.1)
  box(paddock, 0x22282c, 0, 0.66, 0.88, 0.26, 0.07, 0.24).rotation.x = -0.55
  for (const sx of [-0.28, 0.28]) {
    box(paddock, 0x2c3438, sx, 0.68, 0.08, 0.09, 0.3, 0.12)
    piece(paddock, cylinder, 0x9ba6ad, sx * 0.75, 0.46, -0.02, 0.06, 0.26, 0.06).rotation.x = Math.PI / 2
  }
  box(paddock, 0xffd24a, 0, 0.84, 0.06, 0.96, 0.08, 0.28)
  for (const wx of [-0.52, 0.52]) for (const wz of [0.24, 1.16]) {
    piece(paddock, wheel, 0x262c30, wx, 0.25, wz, 0.2, 0.17, 0.2).rotation.z = Math.PI / 2
    piece(paddock, wheel, 0xffd24a, wx, 0.25, wz, 0.11, 0.19, 0.11).rotation.z = Math.PI / 2
  }
  paddock.rotation.y = 0.16

  const pavilion = new Group()
  pad(pavilion, 0xd9bd89, 0, 0.38, 2.66, 2.02)
  box(pavilion, 0xac7451, 0, 0.17, 0.13, 3.82, 0.34, 2.59)
  box(pavilion, 0xffdfa7, 0, 0.38, 0.13, 3.72, 0.14, 2.57)
  for (const x of [-1.56, 1.56]) {
    for (const z of [-0.88, 1.04]) {
      box(pavilion, 0xc98c65, x, 1.33, z, 0.2, 1.82, 0.2)
      box(pavilion, colors.cream, x, 0.51, z, 0.3, 0.25, 0.3)
    }
  }
  roof(pavilion, 0xb95a82, 4.08, 2.89, 2.15, 0.95)
  for (const [index, color] of [0xe66054, 0x508bdb, 0xe66054, 0x508bdb].entries()) {
    const x = (index - 1.5) * 0.67
    box(pavilion, 0xf5ce90, x, 0.65, 0.56, 0.61, 0.41, 0.73)
    if (index % 2) box(pavilion, color, x, 1.07, 0.56, 0.42, 0.42, 0.35)
    else ball(pavilion, color, x, 1.07, 0.56, 0.235)
  }

  for (const [i, building] of [market, farm, station, mosque, workshop, paddock, pavilion].entries()) {
    building.position.set(places[i].x, 0, places[i].z)
    buildings.push(building)
    world.add(building)
  }

  const lamp = (x: number, z: number) => {
    piece(world, log, colors.wood, x, 0.57, z, 0.085, 1.13, 0.085)
    box(world, colors.wood, x + 0.13, 1.08, z, 0.41, 0.1, 0.09)
    box(world, 0xf8db80, x + 0.26, 0.9, z, 0.29, 0.27, 0.25)
    piece(world, cone, colors.dark, x + 0.26, 1.08, z, 0.23, 0.18, 0.22)
  }
  for (const [x, z] of [[-5.15, 2.9], [0.15, -1.9], [4.45, 2.98], [1.25, 5.5]]) lamp(x, z)

  for (const [x, z, color] of [[-2.4, 5.4, 0xffd18a], [3.36, 1.05, 0xffdd8e], [-7.6, 3.8, 0xffb7b3], [7.5, 4.25, 0xbfa8ff], [1.65, -2.15, 0xffe8af]]) {
    const butterfly = new Group()
    butterfly.position.set(x, 0.52, z)
    for (const side of [-1, 1]) {
      const wing = ball(butterfly, color, side * 0.09, 0, 0, 0.096, 0.023, 0.079)
      wing.castShadow = false
    }
    butterflies.push(butterfly)
    world.add(butterfly)
  }

  const avatar = new Group()
  const shadow = new Mesh(disk, ground)
  shadow.position.y = 0.03
  shadow.scale.set(0.4, 1, 0.25)
  avatar.add(shadow)
  const explorer = new Group()
  avatar.add(explorer)
  const limbs = [new Group(), new Group(), new Group(), new Group()]
  for (const [i, side] of [-1, 1].entries()) {
    // Explorer legs + boots with soles & cuffs
    limbs[i].position.set(side * 0.147, 0.41, 0)
    box(limbs[i], 0x2f5a54, 0, -0.115, 0, 0.195, 0.26, 0.215)
    box(limbs[i], 0x457b72, 0, -0.23, 0, 0.21, 0.055, 0.225)
    ball(limbs[i], 0x6b4b38, 0, -0.31, 0.06, 0.122, 0.09, 0.188)
    ball(limbs[i], 0xdfcaa0, 0, -0.365, 0.06, 0.124, 0.032, 0.19)
    // Sleeves, shirt cuffs, and rounded hands
    limbs[i + 2].position.set(side * 0.32, 0.765, 0)
    ball(limbs[i + 2], 0x49ae86, 0, -0.095, 0, 0.116, 0.205, 0.122)
    ball(limbs[i + 2], 0xffd77e, 0, -0.195, 0.015, 0.1, 0.036, 0.1)
    ball(limbs[i + 2], 0xffc38e, 0, -0.265, 0.025, 0.099)
  }
  explorer.add(...limbs)
  // Tunic torso, waist belt + golden buckle, explorer kerchief & detailed backpack
  ball(explorer, 0x3ea683, 0, 0.635, 0, 0.295, 0.34, 0.205)
  piece(explorer, cylinder, 0x6d472d, 0, 0.505, 0, 0.282, 0.06, 0.195)
  box(explorer, 0xffd24a, 0, 0.505, 0.195, 0.1, 0.075, 0.035)
  piece(explorer, cylinder, 0xf6b952, 0, 0.855, 0.02, 0.205, 0.075, 0.165)
  ball(explorer, 0xf39347, 0, 0.79, 0.16, 0.11, 0.085, 0.04)
  for (const side of [-1, 1]) box(explorer, 0xc97336, side * 0.145, 0.68, 0.01, 0.055, 0.27, 0.35)
  ball(explorer, 0xef9b5c, 0, 0.665, -0.185, 0.235, 0.245, 0.155)
  box(explorer, 0xd87f3c, 0, 0.755, -0.21, 0.31, 0.075, 0.2)
  box(explorer, 0xffd24a, 0, 0.64, -0.335, 0.075, 0.05, 0.025)
  // Head, hair curls, ears, expressive sparkling eyes, rosy cheeks, nose & smile
  ball(explorer, 0xffc792, 0, 1.025, 0.05, 0.288, 0.256, 0.25)
  for (const side of [-1, 1]) {
    ball(explorer, 0xffbd85, side * 0.275, 1.015, 0.035, 0.058, 0.068, 0.042)
    ball(explorer, 0x6b452c, side * 0.22, 1.13, -0.02, 0.095, 0.09, 0.12)
    ball(explorer, 0xffffff, side * 0.105, 1.056, 0.272, 0.044, 0.052, 0.02)
    ball(explorer, 0x2c241d, side * 0.105, 1.056, 0.285, 0.029, 0.037, 0.018)
    ball(explorer, 0xffffff, side * 0.114, 1.068, 0.298, 0.011, 0.013, 0.008)
    ball(explorer, 0x4f3524, side * 0.105, 1.125, 0.268, 0.044, 0.012, 0.012)
    ball(explorer, 0xf49686, side * 0.17, 0.995, 0.244, 0.048, 0.032, 0.018)
  }
  ball(explorer, 0x6b452c, 0, 1.12, -0.145, 0.245, 0.135, 0.12)
  ball(explorer, 0xeb9e6d, 0, 1.015, 0.296, 0.034, 0.026, 0.024)
  ball(explorer, 0xc66452, 0, 0.954, 0.286, 0.066, 0.022, 0.012)
  // Explorer hat with ribbon band & front star emblem
  piece(explorer, cylinder, 0xffca64, 0, 1.233, 0.035, 0.395, 0.072, 0.325)
  ball(explorer, 0xfdb957, 0, 1.289, 0.032, 0.265, 0.15, 0.232)
  piece(explorer, cylinder, 0xb87343, 0, 1.269, 0.034, 0.268, 0.046, 0.236)
  ball(explorer, 0xfff0aa, 0, 1.29, 0.262, 0.045, 0.045, 0.022)
  avatar.traverse(object => { if (object instanceof Mesh) object.castShadow = false })
  avatar.scale.setScalar(1.16)
  world.add(avatar)

  return { world, buildings, entrances, butterflies, avatar, explorer, limbs, garden, tractor, fishing }
}
