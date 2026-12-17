import {
  CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, SphereGeometry, Vector3,
} from 'three'
import { fishingFloat, lake, type FishingPhase } from './places'
import { createFishDraw, fishTypes, type FishSpecies } from './fishing'

const appearances = {
  goldfish: { body: 0xf59439, fin: 0xffbd58, width: 0.22, height: 0.25, length: 0.37 },
  tilapia: { body: 0x7488b8, fin: 0x4c628e, width: 0.17, height: 0.22, length: 0.43 },
  catfish: { body: 0x836f88, fin: 0x5c4768, width: 0.24, height: 0.15, length: 0.48 },
  gourami: { body: 0x68ad94, fin: 0x377a70, width: 0.14, height: 0.27, length: 0.4 },
  koi: { body: 0xffedc9, fin: 0xf6cb89, width: 0.18, height: 0.18, length: 0.47 },
} satisfies Record<FishSpecies, { body: number; fin: number; width: number; height: number; length: number }>

export function createFishingModels(drawFish = createFishDraw()) {
  const root = new Group()
  const tackle = new Group()
  const splash = new Group()
  const sphere = new SphereGeometry(1, 12, 8)
  const cylinder = new CylinderGeometry(1, 1, 1, 10)
  const ring = new RingGeometry(0.88, 1, 30).rotateX(-Math.PI / 2)
  const cream = new MeshStandardMaterial({ color: 0xffefc9 })
  const pupil = new MeshBasicMaterial({ color: 0x1a3945 })
  const water = new MeshBasicMaterial({ color: 0xc9f5f9 })
  const rod = new Mesh(cylinder, new MeshStandardMaterial({ color: 0x65432d }))
  const line = new Mesh(cylinder, cream)
  rod.scale.set(0.027, 1, 0.027)
  line.scale.set(0.012, 1, 0.012)

  function oval(group: Group, material: MeshStandardMaterial | MeshBasicMaterial,
    x: number, y: number, z: number, width: number, height: number, length: number,
  ) {
    const mesh = new Mesh(sphere, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(width, height, length)
    group.add(mesh)
    return mesh
  }

  const bobber = new Group()
  oval(bobber, new MeshStandardMaterial({ color: 0xf56055 }), 0, 0.075, 0, 0.106, 0.095, 0.106)
  oval(bobber, cream, 0, 0.017, 0, 0.112, 0.069, 0.112)
  const floatRipple = new Mesh(ring, new MeshBasicMaterial({ color: 0xb8eddf }))
  floatRipple.position.set(fishingFloat.x, 0.056, fishingFloat.z)
  tackle.visible = false
  tackle.add(rod, line, bobber, floatRipple)

  const koiOrange = new MeshStandardMaterial({ color: 0xea663a })
  const koiBlack = new MeshStandardMaterial({ color: 0x4d4151 })
  const whisker = new MeshStandardMaterial({ color: 0xb7a1bd })

  function makeFish(species: FishSpecies) {
    const { body: bodyColor, fin: finColor, width, height, length } = appearances[species]
    const body = new MeshStandardMaterial({ color: bodyColor, roughness: 0.79 })
    const fin = new MeshStandardMaterial({ color: finColor, roughness: 0.84 })
    const fish = new Group()
    fish.name = species
    const tail = new Group()
    tail.position.z = -0.76 * length
    oval(fish, body, 0, 0, 0, width, height, length)
    oval(fish, fin, 0, height * 0.83, -0.06, 0.043, height * 0.54, length * 0.41).rotation.x = -0.32
    for (const side of [-1, 1]) {
      oval(tail, fin, 0, side * 0.105, -0.19, 0.045, 0.084, species === 'goldfish' ? 0.24 : 0.19).rotation.x = side * 0.58
      oval(fish, fin, side * width * 0.78, -0.028, 0.017, 0.11, 0.045, 0.15).rotation.y = -side * 0.4
      oval(fish, cream, side * width * 0.76, 0.06, length * 0.56, 0.064, 0.068, 0.07)
      oval(fish, pupil, side * (width * 0.76 + 0.044), 0.06, length * 0.62, 0.028, 0.038, 0.039)
      if (species === 'catfish') {
        oval(fish, whisker, side * 0.19, -0.045, 0.45, 0.014, 0.014, 0.2).rotation.y = side * 0.95
        oval(fish, whisker, side * 0.14, -0.09, 0.46, 0.012, 0.012, 0.14).rotation.y = side * 0.62
      }
      if (species === 'tilapia') {
        for (const [x, z] of [[0.14, -0.18], [0.158, -0.06], [0.155, 0.08]]) {
          oval(fish, fin, x * side, 0.045, z, 0.018, 0.12, 0.034).rotation.x = 0.22
        }
      }
      if (species === 'gourami') {
        oval(fish, fin, side * 0.086, -0.16, 0.045, 0.015, 0.19, 0.018).rotation.x = 0.63
      }
    }
    if (species === 'koi') {
      oval(fish, koiOrange, 0.057, 0.153, 0.122, 0.091, 0.04, 0.145).rotation.z = -0.33
      oval(fish, koiOrange, -0.112, 0.085, -0.145, 0.049, 0.067, 0.143).rotation.z = -0.45
      oval(fish, koiBlack, 0.097, 0.081, -0.2, 0.059, 0.058, 0.103)
    }
    fish.add(tail)
    return { fish, tail }
  }

  const school = new Group()
  school.name = 'lake-fish'
  const swimmers = fishTypes.map(makeFish)
  for (const { fish } of swimmers) school.add(fish)

  function swim(time: number) {
    for (const [index, { fish, tail }] of swimmers.entries()) {
      const angle = 0.55 + index * (Math.PI * 2 / swimmers.length) + time * (0.31 + index * 0.045)
      const radiusX = 2.94 - index % 3 * 0.38
      const radiusZ = 2.03 - index % 3 * 0.29
      const wag = Math.sin(time * 8 + index)
      fish.position.set(lake.x + Math.cos(angle) * radiusX, 0.139 + wag * 0.022, lake.z + Math.sin(angle) * radiusZ)
      fish.rotation.set(0, Math.atan2(-radiusX * Math.sin(angle), radiusZ * Math.cos(angle)), 0.12 * wag)
      fish.scale.setScalar(0.75 - index % 3 * 0.06)
      tail.rotation.y = 0.62 * wag
    }
  }
  swim(0)

  const catchGroup = new Group()
  catchGroup.name = 'hooked-fish'
  catchGroup.visible = false
  const catchModels = new Map(fishTypes.map(species => [species, makeFish(species)]))
  let nextSpecies = drawFish()
  let hooked = catchModels.get(nextSpecies)!
  for (const { fish } of catchModels.values()) {
    fish.visible = false
    catchGroup.add(fish)
  }
  const splashRings = [0, 0.13].map(offset => ({
    offset,
    mesh: new Mesh(ring, new MeshBasicMaterial({ color: 0xd4f6ee, transparent: true, depthWrite: false })),
  }))
  const droplets = Array.from({ length: 9 }, (_, index) => ({
    mesh: new Mesh(sphere, water),
    angle: index * 2.4,
    distance: 0.47 + (index % 4) * 0.19,
    height: 0.34 + (index % 3) * 0.2,
  }))
  splash.name = 'fishing-splash'
  splash.position.set(fishingFloat.x, 0.054, fishingFloat.z)
  splash.visible = false
  splash.add(...splashRings.map(({ mesh }) => mesh), ...droplets.map(({ mesh }) => mesh))

  const sparkleGeometry = new CircleGeometry(1, 8)
  const corners = sparkleGeometry.attributes.position
  // Pull the diagonal vertices inward to form the four points of the sparkle.
  for (const index of [2, 4, 6, 8]) corners.setXY(index, corners.getX(index) * 0.29, corners.getY(index) * 0.29)
  sparkleGeometry.scale(0.78, 1, 1).rotateX(-0.45)
  const sparkleMaterials = [0xffd04f, 0xfff5cf].map(color =>
    new MeshBasicMaterial({ color, transparent: true, depthWrite: false }),
  )
  const celebration = new Group()
  celebration.name = 'fishing-celebration'
  const sparkles = Array.from({ length: 7 }, (_, index) => {
    const sparkle = new Mesh(sparkleGeometry, sparkleMaterials[index % sparkleMaterials.length])
    const angle = (index + 0.35) * 2 * Math.PI / 7
    return { sparkle, angle, size: 0.13 + (index % 3) * 0.04 }
  })
  celebration.add(...sparkles.map(({ sparkle }) => sparkle))
  celebration.visible = false
  root.add(school, tackle, catchGroup, splash, celebration)

  const up = new Vector3(0, 1, 0)
  const hand = new Vector3()
  const forward = new Vector3()
  const tip = new Vector3()
  const end = new Vector3()
  const direction = new Vector3()
  const landing = new Vector3()
  const surface = new Vector3(fishingFloat.x, 0.12, fishingFloat.z)
  const reelOrigin = new Vector3()
  const pullDuration = 0.56
  const celebrationDuration = 0.98
  const reelDuration = pullDuration + celebrationDuration
  let phase: FishingPhase | 'catch' | undefined
  let time = 0
  let elapsed = 0
  let drawn = false
  let wasReduced = false

  function span(mesh: Mesh, from: Vector3, to: Vector3) {
    direction.subVectors(to, from)
    mesh.position.copy(from).addScaledVector(direction, 0.5)
    mesh.scale.y = direction.length()
    mesh.quaternion.setFromUnitVectors(up, direction.normalize())
  }

  function drawSplash(age: number) {
    splash.visible = age < 0.78
    if (!splash.visible) return
    for (const { mesh, offset } of splashRings) {
      const progress = (age - offset) / 0.65
      mesh.visible = progress >= 0 && progress < 1
      mesh.scale.setScalar(0.24 + Math.max(0, progress) * 1.1)
      mesh.material.opacity = 0.92 * (1 - Math.max(0, progress))
    }
    const flight = Math.min(1, age / 0.57)
    const arc = Math.sin(Math.PI * flight)
    for (const { mesh, angle, distance, height } of droplets) {
      const scatter = 0.12 + distance * flight
      mesh.position.set(Math.cos(angle) * scatter, 0.05 + arc * height, Math.sin(angle) * scatter)
      const size = 0.047 * (1 - flight * 0.66)
      mesh.scale.set(size, size * 1.75, size)
      mesh.visible = flight < 1
    }
  }

  function drawCelebration(progress: number) {
    celebration.visible = true
    celebration.position.copy(catchGroup.position)
    const expansion = 0.48 + 0.62 * (1 - (1 - progress) ** 2)
    const brightness = Math.min(1, (1 - progress) / 0.34)
    for (const material of sparkleMaterials) material.opacity = brightness
    for (const { sparkle, angle, size } of sparkles) {
      sparkle.position.set(Math.cos(angle) * expansion, Math.sin(angle) * expansion, 0.16)
      sparkle.rotation.z = angle + progress * 1.1
      sparkle.scale.setScalar(size * (0.68 + brightness * 0.32))
    }
  }

  function show(next?: FishingPhase, x = 0, z = 0, heading = 0) {
    if (phase === next) return false
    phase = next
    elapsed = 0
    drawn = false
    tackle.visible = next !== undefined
    catchGroup.visible = splash.visible = celebration.visible = false
    if (next === 'waiting') {
      const sideX = Math.cos(heading)
      const sideZ = -Math.sin(heading)
      forward.set(Math.sin(heading), 0, Math.cos(heading))
      hand.set(x + sideX * 0.35, 0.72, z + sideZ * 0.35)
      landing.set(x + sideX * 1.04 + forward.x * 0.42, 1.9, z + sideZ * 1.04 + forward.z * 0.42)
      hooked.fish.visible = false
      hooked = catchModels.get(nextSpecies)!
      hooked.fish.visible = true
    }
    return true
  }

  function reel() {
    if (phase !== 'bite') return undefined
    reelOrigin.copy(catchGroup.visible ? catchGroup.position : surface)
    phase = 'catch'
    elapsed = 0
    drawn = false
    const caught = nextSpecies
    nextSpecies = drawFish()
    return caught
  }

  function update(dt: number, reduced: boolean) {
    if (!reduced) {
      time += dt
      swim(time)
    }
    if (!phase) return false
    elapsed += dt
    if (phase === 'catch' && elapsed >= reelDuration) return show()
    if (drawn && reduced && wasReduced) return false
    drawn = true
    wasReduced = reduced

    const reeling = phase === 'catch'
    const bite = phase === 'bite'
    const reelProgress = reeling ? (reduced ? 1 : Math.min(1, elapsed / pullDuration)) : 0
    tip.copy(hand).addScaledVector(forward, 1.02 - reelProgress * 0.58)
    tip.y += 0.94 + reelProgress * 0.5
    span(rod, hand, tip)

    const bob = reduced ? 0 : Math.sin(elapsed * (bite ? 11 : 3))
    bobber.visible = floatRipple.visible = !reeling
    bobber.position.set(fishingFloat.x, (bite ? 0.09 : 0.15) + bob * (bite ? 0.072 : 0.025), fishingFloat.z)
    floatRipple.scale.setScalar((bite ? 0.46 : 0.26) + bob * 0.08)
    end.copy(bobber.position).y += 0.14

    const fish = catchGroup
    fish.visible = reeling
    splash.visible = celebration.visible = false
    if (bite) {
      const leap = reduced ? 0.25 : elapsed % 1.58
      const progress = Math.min(1, leap / 0.66)
      fish.visible = progress < 1
      fish.position.set(surface.x - 0.26 + progress * 0.62, surface.y + Math.sin(Math.PI * progress) * 0.8, surface.z - 0.23)
      fish.rotation.set(-0.94 + progress * 1.93, 1.12, bob * 0.28)
      fish.scale.setScalar(0.88)
      drawSplash(leap)
    } else if (reeling) {
      const pull = 1 - (1 - reelProgress) ** 2
      const celebrationProgress = reduced ? 0.26 : Math.max(0, (elapsed - pullDuration) / celebrationDuration)
      fish.position.copy(reelOrigin).lerp(landing, pull)
      fish.position.y += Math.sin(Math.PI * reelProgress) * 0.77
      const facing = Math.atan2(landing.x - reelOrigin.x, landing.z - reelOrigin.z)
      fish.rotation.set(-0.16 + (1 - reelProgress) * 0.85, facing * (1 - pull) - 1.32 * pull, bob * 0.23 + 0.19)
      const grow = Math.sin(celebrationProgress * Math.PI) * 0.18
      const fade = Math.min(1, (1 - celebrationProgress) * 4)
      fish.scale.setScalar((1.06 + pull * 0.18 + grow) * fade)
      end.copy(fish.position).y += 0.14
      if (!reduced) drawSplash(elapsed)
      if (reelProgress === 1) drawCelebration(celebrationProgress)
    }
    hooked.tail.rotation.y = bob * 0.68
    span(line, tip, end)
    return true
  }

  return { root, show, reel, update }
}
