import {
  AmbientLight, DirectionalLight, HemisphereLight, Mesh, OrthographicCamera, PCFShadowMap, Plane, Raycaster, Scene,
  Vector2, Vector3, WebGLRenderer,
} from 'three'
import { createIsland, isOnIsland } from './models'
import { places, type Place } from './places'

export type Direction = 'up' | 'down' | 'left' | 'right'
export type Marker = { x: number; y: number }

const spawn = { x: -0.55, z: 4.6 }
const keys: Record<string, Direction> = {
  ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down',
  ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right',
}
const directionVectors: Record<Direction, [number, number]> = {
  up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0],
}

export interface WorldControls {
  explore(): void
  reset(): void
  move(direction: Direction, pressed: boolean): void
  step(direction: Direction): void
  dispose(): void
}

export function mountWorld(host: HTMLElement, callbacks: {
  layout: (markers: Marker[]) => void
  avatarMarker: (marker: Marker) => void
  nearby: (place: Place | undefined) => void
  enter: (place: Place) => void
  unavailable: () => void
}): WorldControls {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const canvas = renderer.domElement
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Peta Pulau AyoMain. Pakai tombol panah atau WASD untuk berjalan.')
  host.append(canvas)

  const scene = new Scene()
  const camera = new OrthographicCamera(-20, 20, 12, -12, 0.1, 125)
  const { world, buildings, clouds, rays, avatar, explorer, limbs } = createIsland()
  scene.add(world, new HemisphereLight(0xfff5d6, 0x88b1a1, 2.15), new AmbientLight(0xffeddd, 0.16))
  const sun = new DirectionalLight(0xffedcc, 2.4)
  sun.position.set(-11, 23, 14)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = sun.shadow.camera.bottom = -18
  sun.shadow.camera.right = sun.shadow.camera.top = 18
  sun.shadow.camera.near = 0.3
  sun.shadow.camera.far = 65
  sun.shadow.normalBias = 0.018
  scene.add(sun)

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const activeKeys = new Map<string, Direction>()
  const pressed = new Set<Direction>()
  const raycaster = new Raycaster()
  const ground = new Plane(new Vector3(0, 1, 0), 0)
  const pointer = new Vector2()
  const groundHit = new Vector3()
  const mark = new Vector3()
  const cloudX = clouds.map(cloud => cloud.position.x)
  const waveX = rays.map(ray => ray.position.x)
  let width = 0
  let height = 0
  let target: { x: number; z: number } | undefined
  let nearest: Place | undefined
  let last = 0
  let time = 0

  function moveable(x: number, z: number) {
    return isOnIsland(x, z) && !places.some(place => Math.abs(x - place.x) < 2.1 && Math.abs(z - place.z) < 1.24)
  }

  function updateNearby() {
    const nearby = places.find(place => Math.hypot(avatar.position.x - place.entrance[0], avatar.position.z - place.entrance[1]) < 1.75)
    if (nearby !== nearest) {
      nearest = nearby
      callbacks.nearby(nearby)
    }
  }

  function screenPoint(x: number, y: number, z: number) {
    mark.set(x, y, z).project(camera)
    return { x: (mark.x + 1) * 50, y: (1 - mark.y) * 50 }
  }

  function showAvatarMarker() {
    callbacks.avatarMarker(screenPoint(avatar.position.x, 1.81, avatar.position.z))
  }

  function reset() {
    target = undefined
    avatar.position.set(spawn.x, 0, spawn.z)
    avatar.rotation.y = Math.PI * 0.42
    updateNearby()
    if (width && height) {
      showAvatarMarker()
      renderer.render(scene, camera)
    }
  }
  reset()

  function resize() {
    width = host.clientWidth
    height = host.clientHeight
    if (!width || !height) return
    const ratio = width / height
    const compact = ratio < 1.32
    const viewHeight = Math.max(compact ? 18.2 : 20.0, (compact ? 29.3 : 34.8) / ratio)
    camera.left = -viewHeight * ratio / 2
    camera.right = -camera.left
    camera.top = viewHeight / 2
    camera.bottom = -camera.top
    const centerX = compact ? 0 : -2.9
    const centerZ = compact ? 0.5 : 0.2
    camera.position.set(centerX + 1.5, 25, centerZ + 26)
    camera.lookAt(centerX, -0.05, centerZ)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    renderer.setPixelRatio(Math.min(devicePixelRatio, compact ? 1.45 : 1.65))
    renderer.setSize(width, height)
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    callbacks.layout(places.map(place => screenPoint(place.entrance[0], 0.38, place.entrance[1] - 0.55)))
    showAvatarMarker()
  }

  function setTarget(x: number, z: number) {
    if (moveable(x, z)) target = { x, z }
  }

  function step(direction: Direction) {
    const [x, z] = directionVectors[direction]
    setTarget(avatar.position.x + x * 0.53, avatar.position.z + z * 0.53)
  }

  function tick(now: number) {
    if (!width || !height || document.hidden) { last = 0; return }
    const inMotion = activeKeys.size || pressed.size || target
    if (last && now - last < (inMotion ? 26 : 56)) return
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0
    last = now
    const directions = new Set([...pressed, ...activeKeys.values()])
    let x = 0
    let z = 0
    for (const direction of directions) {
      x += directionVectors[direction][0]
      z += directionVectors[direction][1]
    }
    if (!directions.size && target) {
      x = target.x - avatar.position.x
      z = target.z - avatar.position.z
    }
    const distance = Math.hypot(x, z)
    const moving = distance > (target ? 0.034 : 0.01)
    if (moving) {
      const speed = reduceMotion.matches && target ? distance : Math.min(distance, dt * 5.1)
      const dx = x / distance * speed
      const dz = z / distance * speed
      const pos = avatar.position
      if (moveable(pos.x + dx, pos.z + dz)) {
        pos.x += dx
        pos.z += dz
      } else if (target) target = undefined
      else {
        if (moveable(pos.x + dx, pos.z)) pos.x += dx
        if (moveable(pos.x, pos.z + dz)) pos.z += dz
      }
      avatar.rotation.y = Math.atan2(x, z)
      updateNearby()
      showAvatarMarker()
    } else if (target) target = undefined

    if (!reduceMotion.matches) {
      time += dt
      const stride = moving ? Math.sin(time * 13) : 0
      explorer.position.y = Math.abs(stride) * 0.09
      for (const [i, limb] of limbs.entries()) limb.rotation.x = (i % 2 ? -1 : 1) * (i < 2 ? 0.62 : -0.45) * stride
      for (const [i, cloud] of clouds.entries()) cloud.position.x = cloudX[i] + Math.sin(time * 0.22 + i * 2) * 0.62
      for (const [i, ray] of rays.entries()) ray.position.x = waveX[i] + Math.sin(time * 0.5 + i) * 0.18
    }
    if (moving || !reduceMotion.matches) renderer.render(scene, camera)
  }

  function onMapClick(event: MouseEvent) {
    if (event.button !== 0) return
    const bounds = canvas.getBoundingClientRect()
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2)
    raycaster.setFromCamera(pointer, camera)
    const hit = raycaster.intersectObjects(buildings)[0]
    if (hit) {
      let root = hit.object
      while (root.parent && root.parent !== world) root = root.parent
      const place = places.find((_, index) => buildings[index].id === root.id)
      if (place) { callbacks.enter(place); return }
    }
    if (raycaster.ray.intersectPlane(ground, groundHit)) setTarget(groundHit.x, groundHit.z)
  }

  function onKeyDown(event: KeyboardEvent) {
    const isPage = event.target === document.body || event.target === document.documentElement || event.target === canvas
    if (!isPage || event.altKey || event.ctrlKey || event.metaKey) return
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
    if (Object.hasOwn(keys, key)) {
      event.preventDefault()
      target = undefined
      activeKeys.set(key, keys[key])
    } else if ((key === 'Enter' || key === ' ') && nearest) {
      event.preventDefault()
      if (!event.repeat) callbacks.enter(nearest)
    }
  }

  function onKeyUp(event: KeyboardEvent) {
    activeKeys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key)
  }
  function stopMoving() { activeKeys.clear(); pressed.clear() }
  function onLost(event: Event) { event.preventDefault(); callbacks.unavailable() }

  const observer = new ResizeObserver(resize)
  observer.observe(host)
  canvas.addEventListener('click', onMapClick)
  canvas.addEventListener('webglcontextlost', onLost)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', stopMoving)
  renderer.setAnimationLoop(tick)
  resize()

  return {
    explore() {
      canvas.focus({ preventScroll: true })
      setTarget(0.72, 1.93)
    },
    reset,
    step,
    move(direction, down) {
      if (down) {
        target = undefined
        pressed.add(direction)
      } else pressed.delete(direction)
    },
    dispose() {
      observer.disconnect()
      renderer.setAnimationLoop(null)
      canvas.removeEventListener('click', onMapClick)
      canvas.removeEventListener('webglcontextlost', onLost)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', stopMoving)
      const geometries = new Set<Mesh['geometry']>()
      const materials = new Set<Exclude<Mesh['material'], unknown[]>>()
      scene.traverse(object => {
        if (object instanceof Mesh) {
          geometries.add(object.geometry)
          for (const material of [object.material].flat()) materials.add(material)
        }
      })
      for (const geometry of geometries) geometry.dispose()
      for (const material of materials) material.dispose()
      sun.shadow.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
