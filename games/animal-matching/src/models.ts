import {
  Box3, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, ConeGeometry, Group, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3,
} from 'three'
import type { AnimalId } from './matching'

// Chunky wooden-toy figurines. Every animal faces +z and is built around its own origin.
type Point = [number, number, number]

const paints = new Map<number, MeshStandardMaterial>()
function paint(color: number) {
  let material = paints.get(color)
  if (!material) paints.set(color, material = new MeshStandardMaterial({ color, roughness: 0.72 }))
  return material
}

function mesh(group: Group, geometry: BufferGeometry, color: number) {
  const part = new Mesh(geometry, paint(color))
  part.castShadow = true
  part.receiveShadow = true
  group.add(part)
  return part
}

const sphere = new SphereGeometry(1, 28, 20)
function ball(group: Group, color: number, at: Point, size: number | Point, turn: Point = [0, 0, 0]) {
  const part = mesh(group, sphere, color)
  part.position.set(...at)
  if (typeof size === 'number') part.scale.setScalar(size)
  else part.scale.set(...size)
  part.rotation.set(...turn)
  return part
}

function limb(group: Group, color: number, from: Point, to: Point, radius: number) {
  const start = new Vector3(...from)
  const path = new Vector3(...to).sub(start)
  const part = mesh(group, new CapsuleGeometry(radius, path.length(), 6, 14), color)
  part.position.copy(start).addScaledVector(path, 0.5)
  part.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), path.normalize())
  return part
}

function spike(group: Group, color: number, at: Point, radius: number, height: number, turn: Point = [0, 0, 0]) {
  const part = mesh(group, new ConeGeometry(radius, height, 18), color)
  part.position.set(...at)
  part.rotation.set(...turn)
  return part
}

function curve(group: Group, color: number, points: Point[], radius: number) {
  const path = new CatmullRomCurve3(points.map(point => new Vector3(...point)))
  mesh(group, new TubeGeometry(path, 24, radius, 10), color)
  ball(group, color, points[points.length - 1], radius)
}

const INK = 0x241c18
const PINK = 0xf29a9a

function eyes(group: Group, x: number, y: number, z: number, size = 0.052) {
  for (const side of [-1, 1]) {
    ball(group, INK, [side * x, y, z], size)
    ball(group, 0xffffff, [side * x + 0.014, y + 0.018, z + size * 0.86], size * 0.34)
  }
}

function legs(group: Group, color: number, hoof: number, x: number, front: number, back: number, height: number, radius: number) {
  for (const side of [-1, 1]) {
    for (const z of [front, back]) {
      limb(group, color, [side * x, radius, z], [side * x, height, z], radius)
      ball(group, hoof, [side * x, radius * 0.75, z + 0.015], [radius * 1.12, radius * 0.75, radius * 1.22])
    }
  }
}

function cat(group: Group) {
  const fur = 0xf2933a, stripe = 0xb85a1c, cream = 0xffe7c4
  ball(group, fur, [0, 0.45, -0.06], [0.36, 0.46, 0.34])
  ball(group, cream, [0, 0.4, 0.16], [0.22, 0.3, 0.16])
  for (const side of [-1, 1]) {
    ball(group, fur, [side * 0.27, 0.2, -0.12], [0.18, 0.2, 0.26])
    limb(group, fur, [side * 0.13, 0.09, 0.24], [side * 0.13, 0.4, 0.2], 0.085)
    ball(group, cream, [side * 0.13, 0.065, 0.3], [0.095, 0.065, 0.12])
    spike(group, fur, [side * 0.23, 1.36, 0.1], 0.14, 0.3, [0, 0, side * -0.28])
    spike(group, PINK, [side * 0.225, 1.33, 0.17], 0.075, 0.18, [0, 0, side * -0.28])
    ball(group, cream, [side * 0.09, 0.93, 0.42], [0.12, 0.09, 0.09])
    for (const tilt of [-0.05, 0.05]) {
      limb(group, cream, [side * 0.14, 0.93 + tilt / 2, 0.47], [side * 0.46, 0.93 + tilt * 2, 0.43], 0.007)
    }
  }
  ball(group, fur, [0, 1.04, 0.12], [0.37, 0.33, 0.33])
  eyes(group, 0.135, 1.08, 0.42)
  ball(group, PINK, [0, 0.965, 0.51], [0.045, 0.032, 0.03])
  for (const x of [-0.1, 0, 0.1]) ball(group, stripe, [x, 1.32, 0.24], [0.028, 0.09, 0.07], [0.55, 0, 0])
  curve(group, fur, [[0, 0.2, -0.35], [0, 0.3, -0.62], [0, 0.72, -0.7], [0, 1.08, -0.58], [0.08, 1.24, -0.45]], 0.075)
  ball(group, cream, [0.08, 1.24, -0.45], 0.085)
}

function dog(group: Group) {
  const fur = 0xd99a52, dark = 0x7a4a2a, cream = 0xf7dfb8
  legs(group, fur, cream, 0.22, 0.3, -0.36, 0.45, 0.1)
  ball(group, fur, [0, 0.58, -0.05], [0.34, 0.32, 0.55])
  ball(group, dark, [0, 0.78, -0.18], [0.24, 0.13, 0.27])
  limb(group, fur, [0, 0.66, 0.3], [0, 0.92, 0.42], 0.17)
  ball(group, fur, [0, 1.07, 0.48], [0.31, 0.29, 0.28])
  ball(group, cream, [0, 0.97, 0.74], [0.18, 0.14, 0.2])
  ball(group, INK, [0, 1.03, 0.93], [0.075, 0.06, 0.05])
  ball(group, PINK, [0, 0.85, 0.8], [0.07, 0.025, 0.12], [0.35, 0, 0])
  eyes(group, 0.12, 1.15, 0.72)
  for (const side of [-1, 1]) ball(group, dark, [side * 0.39, 0.91, 0.4], [0.1, 0.34, 0.17], [-0.15, 0, side * 0.38])
  curve(group, fur, [[0, 0.68, -0.52], [0, 0.86, -0.72], [0, 1.06, -0.72]], 0.07)
}

function cow(group: Group) {
  const white = 0xfbf7ee, black = 0x2f2a28, muzzle = 0xf4a9a4, horn = 0xe8c47a
  legs(group, white, black, 0.27, 0.34, -0.42, 0.45, 0.115)
  ball(group, white, [0, 0.68, -0.06], [0.45, 0.4, 0.66])
  ball(group, black, [0.34, 0.84, -0.25], [0.14, 0.2, 0.25], [0, 0, 0.5])
  ball(group, black, [-0.4, 0.68, 0.08], [0.09, 0.22, 0.24])
  ball(group, black, [-0.12, 0.975, -0.28], [0.23, 0.08, 0.22])
  ball(group, black, [0.41, 0.58, 0.2], [0.07, 0.15, 0.16])
  ball(group, muzzle, [0, 0.34, -0.34], [0.2, 0.13, 0.2])
  ball(group, white, [0, 1.02, 0.55], [0.3, 0.31, 0.27])
  ball(group, black, [0.19, 1.12, 0.66], [0.12, 0.13, 0.15])
  ball(group, muzzle, [0, 0.85, 0.76], [0.28, 0.17, 0.18])
  for (const side of [-1, 1]) {
    ball(group, 0x8e4a4a, [side * 0.1, 0.87, 0.935], [0.036, 0.048, 0.02])
    ball(group, black, [side * 0.42, 1.12, 0.5], [0.18, 0.085, 0.07], [0, 0, side * -0.25])
    ball(group, muzzle, [side * 0.43, 1.115, 0.555], [0.11, 0.045, 0.025], [0, 0, side * -0.25])
    curve(group, horn, [[side * 0.17, 1.27, 0.5], [side * 0.32, 1.4, 0.5], [side * 0.31, 1.55, 0.52]], 0.052)
  }
  eyes(group, 0.13, 1.11, 0.8)
  curve(group, white, [[0, 0.86, -0.68], [0, 0.66, -0.82], [0, 0.34, -0.8]], 0.035)
  ball(group, black, [0, 0.28, -0.8], [0.08, 0.13, 0.08])
}

function chicken(group: Group) {
  const white = 0xfffaf0, wing = 0xf1e3c8, red = 0xdc3b30, yellow = 0xf6ae2d
  for (const side of [-1, 1]) {
    limb(group, yellow, [side * 0.15, 0.04, 0.02], [side * 0.15, 0.42, 0], 0.035)
    for (const toe of [-0.12, 0, 0.12]) limb(group, yellow, [side * 0.15, 0.03, 0.02], [side * 0.15 + toe, 0.03, 0.18], 0.03)
    ball(group, wing, [side * 0.32, 0.66, -0.06], [0.1, 0.22, 0.31], [-0.25, 0, 0])
  }
  ball(group, white, [0, 0.66, -0.03], [0.35, 0.34, 0.43])
  limb(group, white, [0, 0.76, 0.2], [0, 1.02, 0.3], 0.17)
  ball(group, white, [0, 1.12, 0.32], 0.23)
  for (const [y, z, size] of [[1.34, 0.43, 0.08], [1.4, 0.31, 0.105], [1.34, 0.18, 0.085]]) {
    ball(group, red, [0, y, z], [size * 0.6, size, size])
  }
  spike(group, yellow, [0, 1.09, 0.61], 0.085, 0.2, [Math.PI / 2, 0, 0])
  ball(group, red, [0, 0.93, 0.52], [0.05, 0.11, 0.05])
  eyes(group, 0.13, 1.17, 0.5, 0.042)
  for (const [x, y, z] of [[-0.16, 1.08, -0.56], [0, 1.22, -0.58], [0.16, 1.08, -0.56]]) {
    curve(group, wing, [[0, 0.76, -0.3], [x * 0.6, y - 0.1, z + 0.04], [x, y, z - 0.08]], 0.075)
  }
}

function duck(group: Group) {
  const yellow = 0xffd23f, deep = 0xf5b921, orange = 0xf5821f
  for (const side of [-1, 1]) {
    limb(group, orange, [side * 0.18, 0.06, 0.05], [side * 0.18, 0.3, 0], 0.05)
    ball(group, orange, [side * 0.18, 0.035, 0.16], [0.14, 0.035, 0.19])
    ball(group, deep, [side * 0.37, 0.52, -0.12], [0.1, 0.19, 0.33], [0.2, 0, 0])
  }
  ball(group, yellow, [0, 0.48, -0.06], [0.41, 0.31, 0.55])
  spike(group, yellow, [0, 0.67, -0.6], 0.2, 0.4, [-0.95, 0, 0])
  limb(group, yellow, [0, 0.55, 0.28], [0, 0.88, 0.34], 0.17)
  ball(group, yellow, [0, 1, 0.37], 0.27)
  ball(group, orange, [0, 0.95, 0.68], [0.19, 0.055, 0.21])
  ball(group, deep, [0, 0.895, 0.65], [0.15, 0.04, 0.16])
  eyes(group, 0.13, 1.08, 0.59, 0.047)
}

function horse(group: Group) {
  const coat = 0xa9602f, mane = 0x3b2417, nose = 0xd9ab87
  legs(group, coat, mane, 0.2, 0.3, -0.42, 0.68, 0.085)
  ball(group, coat, [0, 0.82, -0.08], [0.3, 0.29, 0.56])
  limb(group, coat, [0, 0.92, 0.28], [0, 1.34, 0.55], 0.15)
  ball(group, coat, [0, 1.46, 0.62], [0.18, 0.19, 0.21])
  limb(group, coat, [0, 1.43, 0.66], [0, 1.2, 0.9], 0.13)
  ball(group, nose, [0, 1.17, 0.93], [0.145, 0.12, 0.13])
  for (const side of [-1, 1]) {
    ball(group, mane, [side * 0.065, 1.18, 1.045], 0.024)
    spike(group, coat, [side * 0.1, 1.67, 0.56], 0.06, 0.2, [0, 0, side * -0.18])
  }
  eyes(group, 0.12, 1.49, 0.78, 0.045)
  for (let index = 0; index < 5; index++) {
    ball(group, mane, [0, 1.62 - index * 0.14, 0.48 - index * 0.095], [0.065, 0.13, 0.12], [0.5, 0, 0])
  }
  ball(group, mane, [0, 1.65, 0.68], [0.08, 0.07, 0.11])
  curve(group, mane, [[0, 0.98, -0.6], [0, 0.9, -0.84], [0, 0.55, -0.9], [0, 0.28, -0.86]], 0.1)
}

function goat(group: Group) {
  const coat = 0xc9bba6, light = 0xf3ead9, horn = 0x6f5a41, hoof = 0x4a3b2c
  legs(group, coat, hoof, 0.2, 0.27, -0.34, 0.47, 0.075)
  ball(group, coat, [0, 0.62, -0.05], [0.3, 0.29, 0.49])
  ball(group, light, [0, 0.5, -0.04], [0.24, 0.18, 0.38])
  limb(group, coat, [0, 0.7, 0.28], [0, 0.98, 0.45], 0.13)
  ball(group, coat, [0, 1.12, 0.5], [0.22, 0.23, 0.22])
  limb(group, light, [0, 1.08, 0.58], [0, 0.95, 0.76], 0.11)
  ball(group, PINK, [0, 0.96, 0.87], [0.055, 0.035, 0.025])
  spike(group, light, [0, 0.73, 0.71], 0.075, 0.3, [Math.PI, 0, 0])
  for (const side of [-1, 1]) {
    ball(group, coat, [side * 0.3, 1.12, 0.45], [0.18, 0.065, 0.08], [0, 0, side * -0.35])
    curve(group, horn, [[side * 0.1, 1.28, 0.5], [side * 0.17, 1.56, 0.4], [side * 0.22, 1.6, 0.18], [side * 0.25, 1.45, 0.06]], 0.05)
  }
  eyes(group, 0.11, 1.17, 0.69, 0.044)
  spike(group, coat, [0, 0.89, -0.53], 0.08, 0.26, [-0.45, 0, 0])
}

function rabbit(group: Group) {
  const fur = 0xded6d2, white = 0xffffff
  ball(group, fur, [0, 0.4, -0.08], [0.34, 0.39, 0.39])
  ball(group, white, [0, 0.37, 0.17], [0.2, 0.26, 0.16])
  for (const side of [-1, 1]) {
    ball(group, fur, [side * 0.27, 0.21, -0.14], [0.16, 0.21, 0.25])
    ball(group, white, [side * 0.27, 0.07, 0.15], [0.11, 0.07, 0.25])
    limb(group, fur, [side * 0.11, 0.07, 0.28], [side * 0.11, 0.34, 0.22], 0.07)
    ball(group, fur, [side * 0.16, 1.31, 0.05], [0.095, 0.35, 0.065], [-0.08, 0, side * -0.14])
    ball(group, PINK, [side * 0.16, 1.31, 0.11], [0.05, 0.27, 0.025], [-0.08, 0, side * -0.14])
    ball(group, white, [side * 0.09, 0.84, 0.4], [0.12, 0.09, 0.09])
  }
  ball(group, fur, [0, 0.92, 0.12], [0.31, 0.29, 0.3])
  eyes(group, 0.125, 0.98, 0.39)
  ball(group, PINK, [0, 0.89, 0.49], [0.045, 0.033, 0.03])
  ball(group, white, [0, 0.79, 0.45], [0.05, 0.07, 0.025])
  ball(group, white, [0, 0.38, -0.49], 0.17)
}

const builders: Record<AnimalId, (group: Group) => void> = {
  kucing: cat, anjing: dog, sapi: cow, ayam: chicken, bebek: duck, kuda: horse, kambing: goat, kelinci: rabbit,
}

export function makeAnimal(id: AnimalId): Group {
  const parts = new Group()
  builders[id](parts)
  const box = new Box3().setFromObject(parts, true)
  const size = box.getSize(new Vector3())
  const scale = Math.min(1, 1.7 / Math.max(size.x, size.y, size.z))
  const center = box.getCenter(new Vector3())
  parts.scale.setScalar(scale)
  parts.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
  return new Group().add(parts)
}

const shade = new MeshBasicMaterial({ color: 0x33291f })

export function silhouette(model: Group): Group {
  const copy = model.clone(true)
  copy.traverse(part => {
    if (!(part instanceof Mesh)) return
    part.material = shade
    part.castShadow = false
  })
  return copy
}
