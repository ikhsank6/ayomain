import {
  AmbientLight, DirectionalLight, Fog, HemisphereLight, Mesh, OrthographicCamera, PCFShadowMap, Plane, Raycaster, Scene,
  Vector2, Vector3, WebGLRenderer,
} from 'three'
import { createWorld, isInWorld } from './models'
import { places, type Place } from './places'
import { gardenBedZ, plotPositions, type Garden } from './garden'

type Direction = 'up' | 'down' | 'left' | 'right'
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
  overview(open: boolean): void
  pause(open: boolean): void
  reset(): void
  steer(x: number, y: number): void
  walkTo(x: number, z: number): void
  showGarden(garden: Garden): void
  dispose(): void
}

export function mountWorld(host: HTMLElement, callbacks: {
  layout: (markers: Marker[]) => void
  avatarMarker: (marker: Marker) => void
  gardenMarker: (marker: Marker) => void
  nearbyPlot: (index: number | undefined) => void
  usePlot: () => void
  nearby: (place: Place | undefined) => void
  enter: (place: Place) => void
  unavailable: () => void
}, arrival?: Place): WorldControls {
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const canvas = renderer.domElement
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Dunia AyoMain. Pakai tombol panah atau WASD untuk berjalan.')
  host.append(canvas)

  const scene = new Scene()
  const camera = new OrthographicCamera(-20, 20, 12, -12, 0.1, 125)
  const { world, buildings, entrances, butterflies, avatar, explorer, limbs, garden } = createWorld()
  scene.fog = new Fog(0xb5d9a8, 29, 74)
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
  const steering = new Vector2()
  const raycaster = new Raycaster()
  const ground = new Plane(new Vector3(0, 1, 0), 0)
  const pointer = new Vector2()
  const groundHit = new Vector3()
  const mark = new Vector3()
  const cameraAim = new Vector3()
  const cameraRight = new Vector3()
  const cameraUp = new Vector3()
  const cameraBack = new Vector3()
  const groundDirection = new Vector3()
  const butterflyOrigins = butterflies.map(butterfly => butterfly.position.clone())
  let width = 0
  let height = 0
  let target: { x: number; z: number } | undefined
  let nearest: Place | undefined
  let nearestPlot: number | undefined
  let gardenState: Garden | undefined
  let gardenChanged = false
  let last = 0
  let time = 0
  let overview = false
  let mapBlend = 0
  let paused = false

  function moveable(x: number, z: number) {
    return isInWorld(x, z) && !places.some(place => Math.abs(x - place.x) < 2.1 && Math.abs(z - place.z) < 1.24)
  }

  function updateNearby() {
    const nearby = places.find(place => Math.hypot(avatar.position.x - place.entrance[0], avatar.position.z - place.entrance[1]) < 1.75)
    if (nearby !== nearest) {
      nearest = nearby
      for (const [i, ring] of entrances.entries()) {
        ring.material.opacity = places[i] === nearest ? 1 : 0.75
        ring.scale.setScalar(places[i] === nearest ? 1.15 : 1)
      }
      callbacks.nearby(nearby)
    }
    let nextPlot: number | undefined
    let distance = 1.34
    for (const [i, plot] of plotPositions.entries()) {
      const current = Math.hypot(avatar.position.x - plot.x, avatar.position.z - plot.z)
      if (current < distance) {
        distance = current
        nextPlot = i
      }
    }
    if (nextPlot !== nearestPlot) {
      nearestPlot = nextPlot
      showGarden(gardenState)
      callbacks.nearbyPlot(nextPlot)
    }
  }

  function showGarden(state?: Garden) {
    gardenState = state
    if (garden.update(state, nearestPlot)) {
      gardenChanged = true
      renderer.shadowMap.needsUpdate = true
    }
  }

  function screenPoint(x: number, y: number, z: number) {
    mark.set(x, y, z).project(camera)
    return { x: (mark.x + 1) * 50, y: (1 - mark.y) * 50 }
  }

  function projectMarkers() {
    callbacks.layout(places.map(place => screenPoint(place.entrance[0], 0.65, place.entrance[1] - 0.55)))
    callbacks.avatarMarker(screenPoint(avatar.position.x, 1.81, avatar.position.z))
    callbacks.gardenMarker(screenPoint(5.55, 1.0, gardenBedZ))
  }

  function placeAvatar(place?: Place) {
    target = undefined
    avatar.position.set(place ? place.entrance[0] : spawn.x, 0, place ? place.entrance[1] + 0.45 : spawn.z)
    avatar.rotation.y = Math.PI
    updateNearby()
    if (width && height) {
      updateCamera()
      projectMarkers()
      renderer.render(scene, camera)
    }
  }
  placeAvatar(arrival)

  function updateCamera(dt?: number) {
    const blend = dt === undefined || reduceMotion.matches ? 1 : 1 - Math.exp(-8 * dt)
    const zoomGoal = Number(overview)
    const zoomDelta = zoomGoal - mapBlend
    if (Math.abs(zoomDelta) > 0.001) mapBlend += zoomDelta * blend
    else mapBlend = zoomGoal
    const x = avatar.position.x * (1 - mapBlend)
    const z = (avatar.position.z - 3.75) * (1 - mapBlend)
    const deltaX = x - cameraAim.x
    const deltaZ = z - cameraAim.z
    if (dt !== undefined && Math.hypot(deltaX, deltaZ, zoomDelta) < 0.002) return false
    cameraAim.x += deltaX * blend
    cameraAim.z += deltaZ * blend
    const ratio = width / height
    const mobile = ratio < 0.9
    const walkHeight = Math.max(12.2, (mobile ? 8.5 : 20) / ratio)
    const mapHeight = Math.max(19.8, 31.8 / ratio)
    const viewHeight = walkHeight + (mapHeight - walkHeight) * mapBlend
    camera.left = -viewHeight * ratio / 2
    camera.right = -camera.left
    camera.top = viewHeight / 2
    camera.bottom = -camera.top
    camera.position.set(cameraAim.x + 1.4, 13.8 + 11.2 * mapBlend, cameraAim.z + 24)
    camera.lookAt(cameraAim)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    cameraRight.setFromMatrixColumn(camera.matrixWorld, 0)
    cameraUp.setFromMatrixColumn(camera.matrixWorld, 1)
    cameraBack.setFromMatrixColumn(camera.matrixWorld, 2)
    return true
  }

  function resize() {
    width = host.clientWidth
    height = host.clientHeight
    if (!width || !height) return
    updateCamera()
    renderer.setPixelRatio(Math.min(devicePixelRatio, width < 680 ? 1.5 : 1.65))
    renderer.setSize(width, height)
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    projectMarkers()
  }

  function setTarget(x: number, z: number) {
    if (moveable(x, z)) target = { x, z }
  }

  function tick(now: number) {
    if (!width || !height || document.hidden || paused) { last = 0; return }
    const strength = steering.length()
    const inMotion = activeKeys.size || strength || target
    if (last && now - last < (inMotion ? 26 : 56)) return
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0
    last = now
    let x = 0
    let z = 0
    if (strength) {
      // Follow the drag on screen by projecting its direction down to the ground.
      groundDirection.copy(cameraRight).multiplyScalar(steering.x).addScaledVector(cameraUp, -steering.y)
      groundDirection.addScaledVector(cameraBack, -groundDirection.y / cameraBack.y)
      x = groundDirection.x
      z = groundDirection.z
    } else if (activeKeys.size) {
      for (const direction of new Set(activeKeys.values())) {
        x += directionVectors[direction][0]
        z += directionVectors[direction][1]
      }
    } else if (target) {
      x = target.x - avatar.position.x
      z = target.z - avatar.position.z
    }
    const distance = Math.hypot(x, z)
    const moving = distance > (target ? 0.034 : 0)
    if (moving) {
      const speed = reduceMotion.matches && target ? distance : Math.min(distance, dt * 5.1 * (strength || 1))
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
    } else if (target) target = undefined

    if (!reduceMotion.matches) {
      time += dt
      const stride = moving ? Math.sin(time * 13) * (strength || 1) : 0
      explorer.position.y = Math.abs(stride) * 0.09
      for (const [i, limb] of limbs.entries()) limb.rotation.x = (i % 2 ? -1 : 1) * (i < 2 ? 0.62 : -0.45) * stride
      for (const [i, butterfly] of butterflies.entries()) {
        const origin = butterflyOrigins[i]
        butterfly.position.set(origin.x + Math.sin(time * 1.5 + i) * 0.46, origin.y + Math.sin(time * 3 + i) * 0.15, origin.z + Math.cos(time * 1.4 + i) * 0.3)
        for (const [side, wing] of butterfly.children.entries()) wing.rotation.z = (side ? -1 : 1) * Math.sin(time * 10) * 0.8
      }
    }
    const cameraMoved = updateCamera(dt)
    if (moving || cameraMoved) projectMarkers()
    if (moving || cameraMoved || gardenChanged || !reduceMotion.matches) {
      renderer.render(scene, camera)
      gardenChanged = false
    }
  }

  function onMapClick(event: MouseEvent) {
    if (event.button !== 0) return
    const bounds = canvas.getBoundingClientRect()
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2)
    raycaster.setFromCamera(pointer, camera)
    const hit = raycaster.intersectObjects(buildings)[0]
    const plotHit = raycaster.intersectObjects(garden.targets)[0]
    if (hit && (!plotHit || hit.distance < plotHit.distance)) {
      let root = hit.object
      while (root.parent && root.parent !== world) root = root.parent
      const place = places.find((_, index) => buildings[index].id === root.id)
      if (place) { callbacks.enter(place); return }
    }
    if (plotHit && !steering.lengthSq()) {
      let plot = plotHit.object
      while (plot.parent && plot.parent !== garden.root) plot = plot.parent
      const index = garden.targets.findIndex(target => target === plot)
      if (index !== -1) {
        const { x, z } = plotPositions[index]
        setTarget(x, z + 0.3)
        return
      }
    }
    if (!steering.lengthSq() && raycaster.ray.intersectPlane(ground, groundHit)) setTarget(groundHit.x, groundHit.z)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (paused || event.altKey || event.ctrlKey || event.metaKey) return
    const isPage = event.target === document.body || event.target === document.documentElement || event.target === canvas
    const isInHud = event.target instanceof Element && host.parentElement?.contains(event.target) && !event.target.closest('dialog')
    if (!isPage && !isInHud) return
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
    if (Object.hasOwn(keys, key)) {
      event.preventDefault()
      target = undefined
      activeKeys.set(key, keys[key])
    } else if (isPage && (key === 'Enter' || key === ' ') && (nearest || nearestPlot !== undefined)) {
      event.preventDefault()
      if (!event.repeat) {
        if (nearest) callbacks.enter(nearest)
        else callbacks.usePlot()
      }
    }
  }

  function onKeyUp(event: KeyboardEvent) {
    activeKeys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key)
  }
  function stopMoving() { activeKeys.clear(); steering.set(0, 0) }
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
    overview(open) { overview = open },
    pause(open) {
      paused = open
      if (open) stopMoving()
    },
    reset() { placeAvatar() },
    walkTo(x, z) {
      canvas.focus({ preventScroll: true })
      setTarget(x, z)
    },
    showGarden,
    steer(x, y) {
      target = undefined
      steering.set(x, y)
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
