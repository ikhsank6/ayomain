import {
  ACESFilmicToneMapping, Box3, DirectionalLight, HemisphereLight, Mesh, type Object3D,
  OrthographicCamera, PCFShadowMap, PlaneGeometry, Scene, ShadowMaterial, Vector3, WebGLRenderer,
} from 'three'

export interface View { width: number; height: number; center: Vector3 }
interface Tween { elapsed: number; ms: number; step: (t: number) => void; done: () => void }

const MIN_TOUCH = 56

/** Camera, light, shadows and the transparent HTML buttons that follow 3D objects. */
export function createStage(host: HTMLElement) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.prepend(renderer.domElement)

  const scene = new Scene()
  const camera = new OrthographicCamera()
  scene.add(new HemisphereLight(0xfff8e5, 0x9e9678, 1.6))
  const sun = new DirectionalLight(0xffe0b1, 2.35)
  sun.position.set(-4, 8, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.left = sun.shadow.camera.bottom = -8
  sun.shadow.camera.right = sun.shadow.camera.top = 8
  sun.shadow.camera.far = 24
  sun.shadow.normalBias = 0.03
  const ground = new Mesh(new PlaneGeometry(100, 100), new ShadowMaterial({ color: 0x3d2013, opacity: 0.32 }))
  ground.rotateX(-Math.PI / 2)
  ground.receiveShadow = true
  scene.add(sun, ground)

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const bound = new Map<HTMLButtonElement, Object3D>()
  const box = new Box3()
  const corner = new Vector3()
  let layout: ((wide: boolean) => View) | undefined
  let tweens: Tween[] = []
  let frame = 0
  let last = 0
  let paused = false
  let width = 1
  let height = 1

  function place() {
    for (const [button, object] of bound) {
      box.setFromObject(object)
      let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
      for (let index = 0; index < 8; index++) {
        corner.set(index & 1 ? box.max.x : box.min.x, index & 2 ? box.max.y : box.min.y, index & 4 ? box.max.z : box.min.z).project(camera)
        const x = (corner.x + 1) * width / 2
        const y = (1 - corner.y) * height / 2
        left = Math.min(left, x); right = Math.max(right, x)
        top = Math.min(top, y); bottom = Math.max(bottom, y)
      }
      button.style.left = `${(left + right) / 2}px`
      button.style.top = `${(top + bottom) / 2}px`
      button.style.width = `${Math.max(MIN_TOUCH, (right - left) * 0.86)}px`
      button.style.height = `${Math.max(MIN_TOUCH, (bottom - top) * 0.86)}px`
    }
  }

  function render() {
    renderer.render(scene, camera)
    place()
  }

  function resize() {
    if (!host.clientWidth || !host.clientHeight) return
    width = host.clientWidth
    height = host.clientHeight
    renderer.setSize(width, height, false)
    refresh()
  }

  function refresh() {
    if (!layout) return
    const aspect = width / height
    const view = layout(aspect >= 1.15)
    const viewHeight = Math.max(view.height, view.width / aspect)
    camera.left = -viewHeight * aspect / 2
    camera.right = viewHeight * aspect / 2
    camera.top = viewHeight / 2
    camera.bottom = -viewHeight / 2
    camera.position.set(view.center.x, view.center.y + 4.4, view.center.z + 12)
    camera.lookAt(view.center)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    render()
  }

  function animate(now: number) {
    frame = 0
    const delta = Math.max(0, now - last)
    last = now
    const running = tweens
    tweens = []
    const rest = running.filter(tween => {
      tween.elapsed += delta
      const t = Math.min(1, tween.elapsed / tween.ms)
      tween.step(t)
      if (t === 1) tween.done()
      return t < 1
    })
    tweens = [...rest, ...tweens]
    render()
    run()
  }

  function run() {
    if (frame || paused || !tweens.length) return
    frame = requestAnimationFrame(animate)
  }

  const observer = new ResizeObserver(resize)
  observer.observe(host)

  return {
    scene,
    get reducedMotion() { return motion.matches },
    /** Positions objects for the current shape of the screen; called again after every resize. */
    arrange(next: (wide: boolean) => View) {
      layout = next
      resize()
    },
    refresh,
    bind(button: HTMLButtonElement, object: Object3D) {
      bound.set(button, object)
      scene.updateMatrixWorld()
      place()
    },
    tween(ms: number, step: (t: number) => void): Promise<void> {
      if (motion.matches) {
        step(1)
        render()
        return Promise.resolve()
      }
      return new Promise(done => {
        if (!frame) last = performance.now()
        tweens.push({ elapsed: 0, ms, step, done })
        run()
      })
    },
    /** Forgets running animations and buttons before a new round. */
    clear() {
      tweens = []
      bound.clear()
    },
    setPaused(value: boolean) {
      paused = value
      if (value) {
        cancelAnimationFrame(frame)
        frame = 0
      } else {
        last = performance.now()
        run()
      }
    },
    dispose() {
      observer.disconnect()
      cancelAnimationFrame(frame)
      renderer.dispose()
    },
  }
}

export type Stage = ReturnType<typeof createStage>
