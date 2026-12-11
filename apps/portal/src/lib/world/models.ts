import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
  DoubleSide, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, SphereGeometry, Vector3,
} from 'three'
import { makeAnimal } from '../../../../../games/animal-matching/src/models'
import { makeFruitModels } from '../../../../../games/counting-fruits/src/models'
import { places } from './places'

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

function coast(angle: number) {
  return 1 + 0.055 * Math.sin(angle * 3 + 0.3) + 0.043 * Math.cos(angle * 5 - 0.8)
}

export function isOnIsland(x: number, z: number, margin = 0.9) {
  const dx = x / 13.1
  const dz = z / 8.6
  return Math.hypot(dx, dz) < coast(Math.atan2(dz, dx)) * margin
}

export function createIsland() {
  const world = new Group()
  const buildings: Group[] = []
  const clouds: Group[] = []
  const rays: Mesh[] = []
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

  function surface(layers: { radius: number; y: number; color: Hue }[]) {
    const vertices: number[] = []
    const shades: number[] = []
    const indices: number[] = []
    const segments = 84
    for (const [layer, band] of layers.entries()) {
      for (let i = 0; i <= segments; i++) {
        const angle = i / segments * Math.PI * 2
        const radius = band.radius * coast(angle)
        vertices.push(Math.cos(angle) * 13.1 * radius, band.y, Math.sin(angle) * 8.6 * radius)
        const color = new Color(band.color).multiplyScalar(0.97 + Math.sin(angle * 9 + layer) * 0.035)
        shades.push(color.r, color.g, color.b)
        if (i === segments || layer === layers.length - 1) continue
        const a = layer * (segments + 1) + i
        const b = a + segments + 1
        indices.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(vertices, 3))
    geo.setAttribute('color', new Float32BufferAttribute(shades, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }

  const island = new Mesh(surface([
    { radius: 0, y: 0, color: 0xa3d774 },
    { radius: 0.64, y: 0, color: 0xa0d36d },
    { radius: 0.94, y: 0, color: 0x8bc565 },
    { radius: 1, y: -0.06, color: 0x78ae58 },
    { radius: 1.025, y: -0.39, color: 0xb8ad71 },
    { radius: 1.072, y: -0.52, color: 0xffdf9d },
    { radius: 1.09, y: -0.69, color: 0xdec288 },
    { radius: 1.042, y: -0.98, color: 0x94ae88 },
  ]), new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide }))
  island.receiveShadow = true
  world.add(island)

  const shallows = new Mesh(surface([
    { radius: 1.065, y: -0.753, color: 0xb6ebcf },
    { radius: 1.16, y: -0.765, color: 0xaeebdb },
    { radius: 1.24, y: -0.78, color: 0xa0e6de },
  ]), new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.72, side: DoubleSide }))
  world.add(shallows)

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
      vertices.push(point.x + tangent.z * edge, y, point.z - tangent.x * edge, point.x - tangent.z * edge, y, point.z + tangent.x * edge)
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

  ribbon([[-7.6, 1.55], [-6.25, 2.05], [-4, 2.7], [-1.3, 2], [0.8, 1.75], [3.8, 2.7], [6.55, 2.8], [8.6, 2.7]], colors.path, 0.82, 0.018)
  ribbon([[0.5, -2.65], [0.65, -1.6], [0.8, -0.2], [0.8, 2.05], [0.15, 4.4], [-0.3, 6.7]], colors.path, 0.84, 0.019)
  pad(world, colors.path, 0.83, 1.92, 1.38, 1.0, 0.022)

  const water = new MeshBasicMaterial({ color: 0xecfffb, transparent: true, opacity: 0.57, depthWrite: false })
  for (let i = 0; i < 32; i++) {
    const angle = i * 2.39996
    const distance = 1.13 + rng() * 0.62
    const x = Math.cos(angle) * 13.1 * distance
    const z = Math.sin(angle) * 8.6 * distance
    const mesh = new Mesh(disk, water)
    mesh.position.set(x, -0.83, z)
    mesh.scale.set(0.24 + rng() * 0.52, 1, 0.065)
    mesh.rotation.y = 0.23
    world.add(mesh)
    rays.push(mesh)
  }

  function tree(x: number, z: number, size: number, style = 0) {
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
    group.position.set(x, 0, z)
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

  for (let i = 0; i < 66; i++) {
    const angle = rng() * Math.PI * 2
    const distance = 0.33 + rng() * 0.63
    const x = Math.cos(angle) * 13.1 * distance
    const z = Math.sin(angle) * 8.6 * distance
    if (Math.abs(x) < 1.4 || Math.abs(z - 2.3) < 1.4 || places.some(place => Math.abs(x - place.x) < 2.8 && Math.abs(z - place.z) < 2.4)) continue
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

  function fence(group: Group, x: number, z: number, count: number, angle = 0) {
    const line = new Group()
    line.position.set(x, 0, z)
    line.rotation.y = angle
    for (let i = 0; i <= count; i++) {
      box(line, colors.cream, i * 0.62, 0.32, 0, 0.145, 0.64, 0.15)
      piece(line, cone, colors.cream, i * 0.62, 0.66, 0, 0.11, 0.16, 0.11)
    }
    for (const y of [0.22, 0.44]) box(line, 0xe7bd86, count * 0.31, y, 0, count * 0.62, 0.11, 0.09)
    group.add(line)
  }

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
  fence(farm, -3.25, 2.1, 4)
  fence(farm, 1.13, 2.07, 4)
  fence(farm, -3.25, 0.25, 3, -Math.PI / 2)
  fence(farm, 3.61, -0.42, 4, -Math.PI / 2)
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

  for (const [i, building] of [market, farm, station].entries()) {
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

  for (const [x, z, scale] of [[-13.1, 4.8, 1.15], [12.1, -6.8, 1.05], [-8.95, -8.7, 0.7], [13.45, 5.7, 0.8]]) {
    const cloud = new Group()
    cloud.position.set(x, 1.1, z)
    cloud.scale.setScalar(scale)
    const wool = new MeshBasicMaterial({ color: 0xfffbef, transparent: true, opacity: 0.83 })
    for (const [cx, cy, radius] of [[-0.65, 0, 0.57], [-0.18, 0.17, 0.73], [0.52, 0.06, 0.6]]) {
      const puff = new Mesh(sphere, wool)
      puff.position.set(cx, cy, 0)
      puff.scale.set(radius, radius * 0.68, radius * 0.72)
      cloud.add(puff)
    }
    clouds.push(cloud)
    world.add(cloud)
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
    limbs[i].position.set(side * 0.147, 0.41, 0)
    box(limbs[i], 0x315c56, 0, -0.125, 0, 0.19, 0.28, 0.21)
    ball(limbs[i], 0x644a39, 0, -0.322, 0.065, 0.12, 0.092, 0.185)
    limbs[i + 2].position.set(side * 0.32, 0.765, 0)
    ball(limbs[i + 2], 0x4cae86, 0, -0.10, 0, 0.113, 0.206, 0.12)
    ball(limbs[i + 2], 0xffbf88, 0, -0.265, 0.025, 0.099)
  }
  explorer.add(...limbs)
  ball(explorer, 0x3fa784, 0, 0.635, 0, 0.29, 0.34, 0.196)
  ball(explorer, 0xef9b5c, 0, 0.675, -0.173, 0.23, 0.24, 0.15)
  ball(explorer, 0xffc792, 0, 1.025, 0.05, 0.285, 0.253, 0.247)
  for (const x of [-0.105, 0.105]) ball(explorer, 0x554436, x, 1.056, 0.274, 0.029, 0.039, 0.021)
  ball(explorer, 0xce7862, 0, 0.958, 0.284, 0.064, 0.02, 0.012)
  piece(explorer, cylinder, 0xffca64, 0, 1.233, 0.035, 0.386, 0.075, 0.316)
  ball(explorer, 0xfdb957, 0, 1.287, 0.032, 0.263, 0.147, 0.23)
  piece(explorer, cylinder, 0xb87343, 0, 1.269, 0.034, 0.264, 0.044, 0.233)
  avatar.traverse(object => { if (object instanceof Mesh) object.castShadow = false })
  avatar.scale.setScalar(1.16)
  world.add(avatar)

  return { world, buildings, clouds, rays, avatar, explorer, limbs }
}
