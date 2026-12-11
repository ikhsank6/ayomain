import { Group, Mesh, MeshStandardMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const paint = (color: number) => new MeshStandardMaterial({ color, roughness: 0.86 })
const straw = [paint(0xf0c04a), paint(0xe3ad36), paint(0xf6cf63)]
const twine = paint(0x8b5a2b)
const linen = paint(0xfff3d6)
const timber = paint(0x8a5531)

function block(group: Group, material: MeshStandardMaterial, w: number, h: number, d: number, x: number, y: number, radius = 0.05) {
  const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), material)
  mesh.position.set(x, y, 0)
  mesh.castShadow = true
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

/** A stack of hay one unit tall, so scale.y is its height. */
export function haystack() {
  const group = new Group()
  for (let layer = 0; layer < 4; layer++) {
    block(group, straw[layer % straw.length], 2.15 - layer * 0.07, 0.26, 0.55, layer % 2 ? 0.05 : -0.05, 0.125 + layer * 0.25, 0.1)
  }
  for (const x of [-0.55, 0.55]) block(group, twine, 0.08, 1.02, 0.6, x, 0.5, 0.02)
  return group
}

/** The cloth the shadow is cast on. */
export function screen() {
  const group = new Group()
  block(group, linen, 2.2, 1.9, 0.06, 0, 1.02)
  for (const x of [-1.18, 1.18]) block(group, timber, 0.15, 2.2, 0.15, x, 1.1)
  block(group, timber, 2.55, 0.14, 0.15, 0, 2.06)
  return group
}
