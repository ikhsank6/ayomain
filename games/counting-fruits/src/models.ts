import {
  BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh,
  MeshStandardMaterial, SphereGeometry, TubeGeometry, CatmullRomCurve3, Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Fruit } from './counting'

const paint = (color: number, roughness = 0.83) => new MeshStandardMaterial({ color, roughness })
const wood = paint(0xb77342)
const crateFloor = paint(0x6b8b6f)
const basketLiner = paint(0xb2a27c)
const rim = paint(0xddaa66)
const darkWood = paint(0x88532f)
const wicker = [paint(0xc6884d), paint(0xe5b277), paint(0xb9763c)]
const green = paint(0x386c53)
const greenLight = paint(0x538669)
const stem = paint(0x705032)
const leaf = paint(0x588240)
const leafLight = paint(0x7da84b)

function solid(geometry: BufferGeometry, material: MeshStandardMaterial, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(geometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function block(w: number, h: number, d: number, material: MeshStandardMaterial, radius = 0.06) {
  return solid(new RoundedBoxGeometry(w, h, d, 2, radius), material)
}

function add(group: Group, object: Mesh, x: number, y: number, z: number) {
  object.position.set(x, y, z)
  group.add(object)
}

export function workbench(width: number, depth: number) {
  const table = new Group()
  add(table, block(width + 0.09, 0.33, depth + 0.09, green), 0, -0.23, 0)
  const planks = [paint(0xefc89b), paint(0xe8ba8b), paint(0xe5b482), paint(0xeac094), paint(0xeec79a)]
  for (let index = 0; index < planks.length; index++) {
    add(table, block(width, 0.14, depth / 5 - 0.025, planks[index]), 0, -0.025, (index - 2) * depth / 5)
  }
  add(table, block(width - 0.22, 0.53, depth - 0.22, green), 0, -0.62, 0)
  add(table, block(width - 0.35, 0.23, 0.08, greenLight), 0, -0.6, depth / 2 - 0.1)
  for (const x of [-width / 2 + 0.4, width / 2 - 0.4]) {
    for (const z of [-depth / 2 + 0.4, depth / 2 - 0.4]) {
      add(table, block(0.26, 0.62, 0.26, darkWood), x, -0.97, z)
    }
  }
  return table
}

export function produceCrate() {
  const crate = new Group()
  add(crate, block(3.25, 0.16, 3.28, wood), 0, 0.103, 0)
  for (let plank = -1; plank <= 1; plank++) {
    add(crate, block(1.015, 0.068, 3.14, crateFloor, 0.025), plank * 1.035, 0.193, 0)
  }
  for (const z of [-1.6, 1.6]) {
    add(crate, block(3.3, 0.28, 0.12, wood), 0, 0.27, z)
    for (const x of [-1.43, 1.43]) {
      add(crate, solid(new SphereGeometry(0.033, 8, 6), darkWood), x, 0.34, z + Math.sign(z) * 0.059)
    }
  }
  for (const x of [-1.59, 1.59]) add(crate, block(0.12, 0.28, 3.12, wood), x, 0.27, 0)
  for (const x of [-1.54, 1.54]) {
    for (const z of [-1.54, 1.54]) add(crate, block(0.14, 0.4, 0.14, darkWood), x, 0.25, z)
  }
  return crate
}

export function wickerBasket() {
  const basket = new Group()
  add(basket, block(3.22, 0.2, 3.2, wicker[1], 0.1), 0, 0.14, 0)
  add(basket, block(3.06, 0.037, 3.06, basketLiner, 0.018), 0, 0.241, 0)
  for (let row = 0; row < 3; row++) {
    const y = 0.18 + row * 0.083
    const side = 1.52 + row * 0.035
    for (const sign of [-1, 1]) {
      add(basket, block(2 * side + 0.08, 0.072, 0.1, wicker[row], 0.03), 0, y, sign * side)
      add(basket, block(0.1, 0.072, 2 * side + 0.08, wicker[row], 0.03), sign * side, y, 0)
    }
  }
  for (const sign of [-1, 1]) {
    add(basket, block(3.32, 0.095, 0.12, rim), 0, 0.418, sign * 1.61)
    add(basket, block(0.12, 0.095, 3.32, rim), sign * 1.61, 0.418, 0)
    for (let index = -7; index <= 7; index++) {
      const stake = index * 0.205
      add(basket, solid(new BoxGeometry(0.041, 0.275, 0.046), wicker[2]), stake, 0.27, sign * 1.59)
      add(basket, solid(new BoxGeometry(0.046, 0.275, 0.041), wicker[2]), sign * 1.59, 0.27, stake)
    }
  }
  for (const x of [-1.58, 1.58]) {
    const curve = new CatmullRomCurve3([
      new Vector3(x, 0.37, -0.54), new Vector3(x, 0.59, -0.35),
      new Vector3(x, 0.69, 0), new Vector3(x, 0.59, 0.35), new Vector3(x, 0.37, 0.54),
    ])
    basket.add(solid(new TubeGeometry(curve, 20, 0.054, 7, false), rim))
  }
  return basket
}

function banana() {
  const fruit = new Group()
  const curve = new CatmullRomCurve3([
    new Vector3(-0.43, 0.22, -0.18), new Vector3(-0.24, 0.13, 0.055),
    new Vector3(0, 0.13, 0.16), new Vector3(0.26, 0.17, 0.08), new Vector3(0.44, 0.28, -0.19),
  ])
  const sections = 24
  const sides = 10
  const skin = new TubeGeometry(curve, sections, 1, sides, false)
  const vertices = skin.getAttribute('position')
  const vertex = new Vector3()
  const colors: number[] = []
  for (let section = 0; section <= sections; section++) {
    const t = section / sections
    const center = curve.getPointAt(t)
    const radius = 0.025 + 0.102 * Math.sin(Math.PI * t) ** 0.66
    for (let side = 0; side <= sides; side++) {
      const index = section * (sides + 1) + side
      vertex.fromBufferAttribute(vertices, index).sub(center)
        .multiplyScalar(radius * (side % 2 === 0 ? 1 : 0.94)).add(center)
      vertices.setXYZ(index, vertex.x, vertex.y, vertex.z)
      const tip = section < 2 || section > sections - 2
      colors.push(...(tip ? [0.27, 0.24, 0.065] : [1, 0.65 + 0.15 * vertex.y, 0.072]))
    }
  }
  skin.setAttribute('color', new Float32BufferAttribute(colors, 3))
  skin.computeVertexNormals()
  fruit.add(solid(skin, new MeshStandardMaterial({ vertexColors: true, roughness: 0.53 })))
  const tip = solid(new CylinderGeometry(0.029, 0.045, 0.12, 8), leaf, -0.47, 0.255, -0.22)
  tip.rotation.z = 0.8
  fruit.add(tip)
  return fruit
}

function roundFruit(kind: 'apple' | 'orange') {
  const fruit = new Group()
  const sphere = new SphereGeometry(kind === 'apple' ? 0.34 : 0.325, 24, 17)
  if (kind === 'apple') {
    const points = sphere.getAttribute('position')
    for (let index = 0; index < points.count; index++) {
      const x = points.getX(index)
      const y = points.getY(index)
      const z = points.getZ(index)
      const radial = Math.hypot(x, z) / 0.34
      const lobes = 1 + 0.035 * Math.cos(Math.atan2(z, x) * 5) + y * 0.27
      points.setXYZ(index, x * lobes, y * 0.91 - 0.065 * Math.sign(y) * (1 - radial) ** 3, z * lobes)
    }
    sphere.computeVertexNormals()
  }
  fruit.add(solid(sphere, paint(kind === 'apple' ? 0xd84937 : 0xffa52e, kind === 'apple' ? 0.36 : 0.71), 0, 0.31, 0))
  const twig = solid(new CylinderGeometry(0.026, 0.04, 0.14, 8), stem, 0.02, 0.643, 0)
  twig.rotation.z = -0.24
  fruit.add(twig)
  const blade = solid(new SphereGeometry(0.15, 12, 8), kind === 'apple' ? leaf : leafLight, 0.14, 0.686, 0)
  blade.scale.set(1, 0.22, 0.51)
  blade.rotation.z = 0.38
  fruit.add(blade)
  return fruit
}

export function makeFruitModels(): Record<Fruit, Group> {
  return { banana: banana(), apple: roundFruit('apple'), orange: roundFruit('orange') }
}
