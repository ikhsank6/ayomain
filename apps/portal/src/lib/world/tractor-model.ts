import { BoxGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, TorusGeometry } from 'three'
import { tractorHome } from './places'

export function createTractor() {
  const root = new Group()
  root.position.set(tractorHome.x, 0, tractorHome.z)
  root.rotation.y = -0.58
  const box = new BoxGeometry(1, 1, 1)
  const cylinder = new CylinderGeometry(1, 1, 1, 14)
  const rim = new TorusGeometry(1, 0.13, 8, 16)
  const paint = new MeshStandardMaterial({ color: 0xe8943e, roughness: 0.72 })
  const cream = new MeshStandardMaterial({ color: 0xffd486, roughness: 0.77 })
  const dark = new MeshStandardMaterial({ color: 0x303f3b, roughness: 0.94 })
  const tread = new MeshStandardMaterial({ color: 0x43534a, roughness: 0.94 })
  const metal = new MeshStandardMaterial({ color: 0x819787, roughness: 0.72 })
  const light = new MeshStandardMaterial({ color: 0xffecc2, emissive: 0x865528, emissiveIntensity: 0.32 })
  const shadow = new Mesh(new CircleGeometry(1, 24).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: 0x466133, transparent: true, opacity: 0.28, depthWrite: false }))
  shadow.position.y = 0.028
  shadow.scale.set(0.91, 1, 1.22)
  root.add(shadow)

  function part(parent: Group, shape: typeof box | typeof cylinder | typeof rim, material: MeshStandardMaterial,
    x: number, y: number, z: number, sx: number, sy: number, sz: number) {
    const mesh = new Mesh(shape, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(sx, sy, sz)
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  part(root, box, dark, 0, 0.44, 0.14, 0.95, 0.21, 1.97)
  part(root, box, paint, 0, 0.78, 0.55, 0.82, 0.64, 0.91)
  part(root, box, cream, 0, 1.106, 0.54, 0.86, 0.065, 0.91)
  part(root, box, cream, 0, 0.3, 1.06, 1.08, 0.13, 0.18)
  part(root, box, dark, 0, 0.77, 1.016, 0.58, 0.40, 0.07)
  for (const x of [-0.18, -0.09, 0, 0.09, 0.18]) part(root, box, metal, x, 0.77, 1.054, 0.037, 0.30, 0.018)
  for (const x of [-0.365, 0.365]) part(root, cylinder, light, x, 0.88, 1.022, 0.09, 0.09, 0.09).rotation.x = Math.PI / 2
  part(root, box, dark, 0, 0.96, -0.45, 0.52, 0.11, 0.46)
  part(root, box, dark, 0, 1.09, -0.66, 0.52, 0.27, 0.09)
  part(root, cylinder, metal, 0, 0.96, 0.14, 0.041, 0.39, 0.041).rotation.x = 0.32
  part(root, rim, dark, 0, 1.16, 0.08, 0.17, 0.17, 0.17).rotation.x = -0.88
  part(root, cylinder, dark, -0.31, 1.34, 0.64, 0.048, 0.54, 0.048)
  part(root, cylinder, metal, -0.31, 1.61, 0.64, 0.06, 0.04, 0.06)

  for (const side of [-1, 1]) {
    part(root, box, paint, side * 0.55, 1.015, -0.55, 0.32, 0.13, 0.92)
    part(root, box, metal, side * 0.66, 0.38, -0.12, 0.27, 0.09, 0.31)
    part(root, box, dark, side * 0.44, 1.67, -0.77, 0.067, 1.27, 0.067)
  }
  part(root, box, cream, 0, 2.31, -0.38, 1.13, 0.115, 1.12)
  part(root, box, paint, 0, 2.36, -0.38, 1.09, 0.07, 1.07)

  const wheels: { group: Group; radius: number }[] = []
  for (const [z, radius, x, width] of [[-0.58, 0.48, 0.62, 0.31], [0.66, 0.33, 0.59, 0.24]]) {
    for (const side of [-1, 1]) {
      const wheel = new Group()
      wheel.position.set(side * x, radius, z)
      part(wheel, cylinder, dark, 0, 0, 0, radius, width, radius).rotation.z = Math.PI / 2
      part(wheel, cylinder, cream, side * width * 0.51, 0, 0, radius * 0.57, 0.043, radius * 0.57).rotation.z = Math.PI / 2
      part(wheel, cylinder, metal, side * width * 0.61, 0, 0, radius * 0.25, 0.058, radius * 0.25).rotation.z = Math.PI / 2
      for (let i = 0; i < 9; i++) {
        const angle = i * Math.PI * 2 / 9
        part(wheel, box, tread, 0, Math.cos(angle) * radius * 0.95, Math.sin(angle) * radius * 0.95, width * 1.07, radius * 0.16, radius * 0.36).rotation.x = angle
      }
      root.add(wheel)
      wheels.push({ group: wheel, radius })
    }
  }

  return { root, roll(distance: number) {
    for (const wheel of wheels) wheel.group.rotation.x += distance / wheel.radius
  } }
}
