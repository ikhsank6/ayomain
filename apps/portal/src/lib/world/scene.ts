import {
  AmbientLight, DirectionalLight, Fog, Group, HemisphereLight, Mesh, OrthographicCamera, PCFShadowMap, Plane, Raycaster, Scene,
  Vector2, Vector3, WebGLRenderer,
} from 'three'
import { createWorld } from './models'
import { places, type Place } from './places'
import { fieldPlotAt, fieldPlots, gardenBedZ, plotPlant, plotPosition, plotPositions, type FieldPlot, type Garden, type GardenPlot, type GardenTool } from './garden'
import { createGardenEffects } from './garden-effects'
import { isMoveable, planWalkPath, type AvatarPose, type WorldPoint } from './minimap'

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
  selectGardenTool(tool?: GardenTool): void
  playGardenEffect(tool: GardenTool, plot: GardenPlot): void
  dispose(): void
}

export function mountWorld(host: HTMLElement, callbacks: {
  layout: (markers: Marker[]) => void
  avatarMarker: (marker: Marker) => void
  avatarPose?: (pose: AvatarPose) => void
  gardenMarker: (marker: Marker) => void
  nearbyPlot: (plot: GardenPlot | undefined) => void
  usePlot: (plot: GardenPlot) => void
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
  const gardenEffects = createGardenEffects(world, limbs[3])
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
  let path: WorldPoint[] = []
  let nearest: Place | undefined
  let nearestPlot: GardenPlot | undefined
  let selectedPlot: GardenPlot | undefined
  let pendingPlot: GardenPlot | undefined
  let hoveredField: FieldPlot | undefined
  let gardenTool: GardenTool | undefined
  let gardenState: Garden | undefined
  let gardenChanged = false
  let last = 0
  let time = 0
  let overview = false
  let mapBlend = 0
  let paused = false
  let pointerStart: { id: number; x: number; y: number } | undefined
  let dragged = false

  function emitPose() {
    callbacks.avatarPose?.({
      x: avatar.position.x,
      z: avatar.position.z,
      heading: (180 - avatar.rotation.y * 180 / Math.PI + 360) % 360,
      target: path.length ? path[path.length - 1] : undefined,
    })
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
    let nextPlot: GardenPlot | undefined
    let distance = 1.34
    if (selectedPlot !== undefined) {
      const point = plotPosition(selectedPlot)!
      if (Math.hypot(avatar.position.x - point.x, avatar.position.z - point.z) <= distance) nextPlot = selectedPlot
      else if (!path.length) selectedPlot = undefined
    }
    if (nextPlot === undefined && pendingPlot === undefined) {
      for (const [i, plot] of plotPositions.entries()) {
        const current = Math.hypot(avatar.position.x - plot.x, avatar.position.z - plot.z)
        if (current < distance) {
          distance = current
          nextPlot = i
        }
      }
      for (const [id, plot] of fieldPlots) {
        if (gardenTool !== 'hoe' && plotPlant(gardenState, id) === undefined) continue
        const current = Math.hypot(avatar.position.x - plot.x, avatar.position.z - plot.z)
        if (current < distance) {
          distance = current
          nextPlot = id
        }
      }
    }
    if (nextPlot !== nearestPlot) {
      nearestPlot = nextPlot
      highlightPlot()
      callbacks.nearbyPlot(nextPlot)
    }
  }

  function highlightPlot() {
    if (garden.highlight(hoveredField ?? nearestPlot, gardenTool === 'hoe' && !overview)) gardenChanged = true
  }

  function showGarden(state?: Garden) {
    gardenState = state
    if (garden.update(state)) {
      gardenChanged = true
      renderer.shadowMap.needsUpdate = true
    }
    updateNearby()
    highlightPlot()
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
    path = []
    selectedPlot = pendingPlot = undefined
    avatar.position.set(place ? place.entrance[0] : spawn.x, 0, place ? place.entrance[1] + 0.45 : spawn.z)
    avatar.rotation.y = Math.PI
    updateNearby()
    emitPose()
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
    if (!isMoveable(x, z)) return
    path = planWalkPath({ x: avatar.position.x, z: avatar.position.z }, { x, z })
    emitPose()
  }

  function cancelPlotWalk() {
    if (pendingPlot !== undefined) path = []
    selectedPlot = pendingPlot = undefined
  }

  function usePendingPlot() {
    if (pendingPlot === undefined || path.length) return
    const plot = pendingPlot
    pendingPlot = undefined
    updateNearby()
    if (plot === nearestPlot) callbacks.usePlot(plot)
  }

  function targetPlot(plot: GardenPlot) {
    const point = plotPosition(plot)!
    const dx = avatar.position.x - point.x
    const dz = avatar.position.z - point.z
    const distance = Math.hypot(dx, dz)
    selectedPlot = plot
    pendingPlot = gardenTool ? plot : undefined
    if (distance > 1.05) setTarget(point.x + dx / distance * 0.72, point.z + dz / distance * 0.72)
    else {
      path = []
      emitPose()
    }
    updateNearby()
    usePendingPlot()
  }

  function tick(now: number) {
    if (!width || !height || document.hidden || paused) { last = 0; return }
    const strength = steering.length()
    const destination = path[0]
    const inMotion = activeKeys.size || strength || destination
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
    } else if (destination) {
      if (reduceMotion.matches) {
        const final = path[path.length - 1]
        const dx = final.x - avatar.position.x
        const dz = final.z - avatar.position.z
        if (Math.hypot(dx, dz) > 0.034) avatar.rotation.y = Math.atan2(dx, dz)
        avatar.position.set(final.x, 0, final.z)
        path = []
        updateNearby()
        usePendingPlot()
        updateCamera(dt)
        projectMarkers()
        emitPose()
        renderer.render(scene, camera)
        gardenChanged = false
        return
      }
      x = destination.x - avatar.position.x
      z = destination.z - avatar.position.z
    }
    const distance = Math.hypot(x, z)
    const moving = distance > (destination ? 0.034 : 0)
    let poseChanged = false
    if (moving) {
      const speed = Math.min(distance, dt * 5.1 * (strength || 1))
      const dx = x / distance * speed
      const dz = z / distance * speed
      const pos = avatar.position
      if (isMoveable(pos.x + dx, pos.z + dz)) {
        pos.x += dx
        pos.z += dz
      } else if (destination) {
        path = []
        poseChanged = true
      } else {
        if (isMoveable(pos.x + dx, pos.z)) pos.x += dx
        if (isMoveable(pos.x, pos.z + dz)) pos.z += dz
      }
      avatar.rotation.y = Math.atan2(x, z)
      if (destination && path.length && Math.hypot(destination.x - pos.x, destination.z - pos.z) <= 0.034) {
        path.shift()
        poseChanged = true
      }
      updateNearby()
      poseChanged = true
    } else if (destination) {
      path.shift()
      poseChanged = true
    }
    usePendingPlot()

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
    const effectChanged = gardenEffects.update(dt)
    const cameraMoved = updateCamera(dt)
    if (moving || cameraMoved) projectMarkers()
    if (poseChanged) emitPose()
    if (moving || cameraMoved || gardenChanged || effectChanged || !reduceMotion.matches) {
      renderer.render(scene, camera)
      gardenChanged = false
    }
  }

  function pointAtPointer(event: MouseEvent) {
    const bounds = canvas.getBoundingClientRect()
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2)
    raycaster.setFromCamera(pointer, camera)
  }

  function setHoveredField(field?: FieldPlot) {
    if (hoveredField === field) return
    hoveredField = field
    highlightPlot()
  }

  function onPointerDown(event: PointerEvent) {
    if (event.pointerType === 'touch' && pointerStart === undefined) {
      pointerStart = { id: event.pointerId, x: event.clientX, y: event.clientY }
      dragged = false
    }
  }

  function onPointerTrack(event: PointerEvent) {
    if (pointerStart?.id === event.pointerId && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) >= 8) {
      dragged = true
    }
  }

  function onPointerMove(event: PointerEvent) {
    if (gardenTool !== 'hoe' || overview || paused || event.pointerType === 'touch') return
    pointAtPointer(event)
    setHoveredField(raycaster.ray.intersectPlane(ground, groundHit) ? fieldPlotAt(groundHit.x, groundHit.z) : undefined)
  }

  function clearPointer(event: PointerEvent) {
    if (pointerStart?.id !== event.pointerId) return
    pointerStart = undefined
    if (event.type === 'pointercancel') dragged = false
  }

  function onPointerLeave() { setHoveredField() }

  function onMapClick(event: MouseEvent) {
    if (dragged) { dragged = false; return }
    if (event.button !== 0 || paused) return
    pointAtPointer(event)
    const hit = raycaster.intersectObjects(buildings)[0]
    const targets: Mesh[] = []
    for (const group of garden.targets.keys()) {
      group.traverseVisible(object => { if (object instanceof Mesh) targets.push(object) })
    }
    const plotHit = raycaster.intersectObjects(targets, false)[0]
    if (hit && (!plotHit || hit.distance < plotHit.distance)) {
      let root = hit.object
      while (root.parent && root.parent !== world) root = root.parent
      const place = places.find((_, index) => buildings[index].id === root.id)
      if (place) { callbacks.enter(place); return }
    }
    if (plotHit && !steering.lengthSq() && !overview) {
      let plot = plotHit.object
      while (plot.parent && plot.parent !== garden.root) plot = plot.parent
      const id = plot instanceof Group ? garden.targets.get(plot) : undefined
      if (id !== undefined) {
        targetPlot(id)
        return
      }
    }
    if (!steering.lengthSq() && raycaster.ray.intersectPlane(ground, groundHit)) {
      const id = fieldPlotAt(groundHit.x, groundHit.z)
      if (!overview && gardenTool === 'hoe' && id !== undefined) targetPlot(id)
      else {
        cancelPlotWalk()
        setTarget(groundHit.x, groundHit.z)
      }
    }
  }

  function onKeyDown(event: KeyboardEvent) {
    if (paused || event.altKey || event.ctrlKey || event.metaKey) return
    const isPage = event.target === document.body || event.target === document.documentElement || event.target === canvas
    const isInHud = event.target instanceof Element && host.parentElement?.contains(event.target) && !event.target.closest('dialog')
    if (!isPage && !isInHud) return
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
    if (Object.hasOwn(keys, key)) {
      event.preventDefault()
      const wasWalking = path.length
      cancelPlotWalk()
      if (wasWalking) { path = []; emitPose() }
      activeKeys.set(key, keys[key])
    } else if (isPage && (key === 'Enter' || key === ' ') && (nearest || nearestPlot !== undefined)) {
      event.preventDefault()
      if (!event.repeat) {
        if (nearest) callbacks.enter(nearest)
        else if (nearestPlot !== undefined) callbacks.usePlot(nearestPlot)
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
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('click', onMapClick)
  canvas.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointermove', onPointerTrack)
  window.addEventListener('pointerup', clearPointer)
  window.addEventListener('pointercancel', clearPointer)
  canvas.addEventListener('pointerleave', onPointerLeave)
  canvas.addEventListener('webglcontextlost', onLost)
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', stopMoving)
  renderer.setAnimationLoop(tick)
  resize()

  return {
    overview(open) {
      overview = open
      if (open && pendingPlot !== undefined) { cancelPlotWalk(); emitPose() }
      hoveredField = undefined
      updateNearby()
      highlightPlot()
    },
    pause(open) {
      paused = open
      if (open) {
        stopMoving()
        if (pendingPlot !== undefined) { cancelPlotWalk(); emitPose() }
      }
    },
    reset() { placeAvatar() },
    walkTo(x, z) {
      canvas.focus({ preventScroll: true })
      cancelPlotWalk()
      setTarget(x, z)
    },
    showGarden,
    selectGardenTool(tool) {
      if (pendingPlot !== undefined) { cancelPlotWalk(); emitPose() }
      gardenTool = tool
      hoveredField = undefined
      gardenEffects.select(tool)
      updateNearby()
      highlightPlot()
      gardenChanged = true
    },
    playGardenEffect(tool, plot) {
      const point = plotPosition(plot)!
      const dx = point.x - avatar.position.x
      const dz = point.z - avatar.position.z
      if (Math.hypot(dx, dz) > 0.05) avatar.rotation.y = Math.atan2(dx, dz)
      gardenEffects.play(tool, point.x, typeof plot === 'number' ? 0.245 : 0.068, point.z, avatar.position.x, avatar.position.z, reduceMotion.matches)
      gardenChanged = true
      emitPose()
    },
    steer(x, y) {
      const wasWalking = path.length
      if (x || y) cancelPlotWalk()
      if (wasWalking) { path = []; emitPose() }
      steering.set(x, y)
    },
    dispose() {
      observer.disconnect()
      renderer.setAnimationLoop(null)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('click', onMapClick)
      canvas.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointermove', onPointerTrack)
      window.removeEventListener('pointerup', clearPointer)
      window.removeEventListener('pointercancel', clearPointer)
      canvas.removeEventListener('pointerleave', onPointerLeave)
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
