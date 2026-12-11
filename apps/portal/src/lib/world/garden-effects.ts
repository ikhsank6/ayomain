import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, RingGeometry, SphereGeometry, TorusGeometry } from 'three'
import type { GardenTool } from './garden'

export function createGardenEffects(world: Group, arm: Group) {
  const box = new BoxGeometry(1, 1, 1)
  const ball = new SphereGeometry(1, 10, 6)
  const cylinder = new CylinderGeometry(1, 1, 1, 10)
  const loop = new TorusGeometry(1, 0.15, 6, 16)
  const wood = new MeshBasicMaterial({ color: 0xb57843 })
  const steel = new MeshBasicMaterial({ color: 0x899f9a })
  const blue = new MeshBasicMaterial({ color: 0x38a8d6 })
  const trim = new MeshBasicMaterial({ color: 0x82d9ed })
  const straw = new MeshBasicMaterial({ color: 0xe5ae68 })
  const paper = new MeshBasicMaterial({ color: 0xfbedaa })
  const tools: Record<GardenTool, Group> = { hoe: new Group(), seed: new Group(), water: new Group(), harvest: new Group() }

  function part(parent: Group, geometry: typeof box | typeof ball | typeof cylinder | typeof loop, material: MeshBasicMaterial,
    x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }

  const { hoe, seed, water, harvest } = tools
  part(hoe, box, wood, 0, -0.09, 0.02, 0.065, 0.73, 0.065).rotation.x = -0.24
  part(hoe, box, steel, 0, -0.44, 0.12, 0.18, 0.09, 0.22).rotation.x = 0.42
  part(seed, box, paper, 0, -0.05, 0.05, 0.17, 0.25, 0.075).rotation.z = -0.15
  part(seed, ball, wood, 0, -0.03, 0.095, 0.044, 0.062, 0.01)
  part(water, cylinder, blue, 0, -0.14, 0.08, 0.135, 0.21, 0.146)
  part(water, loop, trim, 0, -0.05, -0.082, 0.105, 0.104, 0.105).rotation.y = Math.PI / 2
  part(water, cylinder, blue, 0, -0.12, 0.24, 0.038, 0.24, 0.038).rotation.x = 1.11
  part(water, cylinder, trim, 0, -0.065, 0.351, 0.062, 0.047, 0.062).rotation.x = 1.11
  part(harvest, cylinder, straw, 0, -0.16, 0.089, 0.155, 0.2, 0.182)
  part(harvest, loop, wood, 0, -0.065, 0.089, 0.16, 0.14, 0.14)
  for (const model of Object.values(tools)) {
    model.position.set(0.045, -0.25, 0.025)
    model.visible = false
    arm.add(model)
  }

  const burst = new Group()
  const pigment = new MeshBasicMaterial()
  const rippleMaterial = new MeshBasicMaterial({ transparent: true, depthWrite: false })
  const ripple = new Mesh(new RingGeometry(0.79, 1, 32).rotateX(-Math.PI / 2), rippleMaterial)
  burst.add(ripple)
  const particles = Array.from({ length: 16 }, () => new Mesh(ball, pigment))
  burst.add(...particles)
  burst.visible = false
  world.add(burst)

  const colors = { hoe: 0xab6e42, seed: 0xffda75, water: 0x62dbff, harvest: 0xffce62 }
  let selected: GardenTool | undefined
  let action: GardenTool | undefined
  let elapsed = 0
  let fromX = 0
  let fromZ = 0
  let reduced = false

  function showTool() {
    for (const id of Object.keys(tools) as GardenTool[]) tools[id].visible = id === (action ?? selected)
  }

  function update(dt: number) {
    if (!action) return false
    elapsed += dt
    const progress = elapsed / (reduced ? 0.38 : 0.88)
    if (progress >= 1) {
      action = undefined
      burst.visible = false
      showTool()
      return true
    }
    const water = action === 'water'
    if (!reduced) {
      arm.rotation.x = action === 'hoe'
        ? -1.55 * Math.sin(Math.PI * Math.min(1, progress * 1.7))
        : -0.96 * Math.sin(Math.PI * progress)
    }
    const surface = 0.025
    for (const [index, dot] of particles.entries()) {
      const phase = reduced ? 0.65 : (progress - index * (water ? 0.021 : 0.011)) / (water ? 0.65 : 0.8)
      dot.visible = phase >= 0 && phase < 1
      const angle = index * 2.4
      const scatter = (0.18 + index % 4 * 0.077) * phase
      const height = Math.sin(Math.PI * phase) * (0.24 + index % 3 * 0.075)
      const origin = water && !reduced ? (1 - phase) * 0.73 : 0
      dot.position.set(fromX * origin + Math.cos(angle) * scatter, surface + height + origin * 0.75, fromZ * origin + Math.sin(angle) * scatter)
      const size = 0.047 * (1 - phase * 0.61)
      dot.scale.set(size, size * (water ? 1.48 : 1), size)
    }
    ripple.visible = action === 'water' || action === 'harvest'
    ripple.scale.setScalar(0.15 + (reduced ? 0.65 : progress) * 0.46)
    ripple.position.y = surface
    rippleMaterial.opacity = reduced ? 0.8 : 0.95 * (1 - progress)
    return true
  }

  return {
    select(tool?: GardenTool) { selected = tool; showTool() },
    play(tool: GardenTool, x: number, y: number, z: number, avatarX: number, avatarZ: number, reduceMotion: boolean) {
      action = tool
      elapsed = 0
      reduced = reduceMotion
      fromX = avatarX - x
      fromZ = avatarZ - z
      pigment.color.set(colors[tool])
      rippleMaterial.color.copy(pigment.color)
      burst.position.set(x, y, z)
      burst.visible = true
      showTool()
      update(0)
    },
    update,
  }
}
