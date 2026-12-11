import {
  ACESFilmicToneMapping, Color, DirectionalLight, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, OrthographicCamera, PCFShadowMap, ShadowMaterial,
  PlaneGeometry, RingGeometry, Scene, Vector3, WebGLRenderer,
} from 'three'
import { makeFruitModels, produceCrate, wickerBasket, workbench } from './models'
import type { Fruit } from './counting'

interface FruitPiece { model: Group; button: HTMLButtonElement }
interface Flight { from: Vector3; to: Vector3; start: number }

const slotColor = new Color(0x92613e)
const helpColor = new Color(0x28654d)
const excessColor = new Color(0xab552c)

export class MarketScene {
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera()
  private readonly renderer: WebGLRenderer
  private readonly crate = produceCrate()
  private readonly basket = wickerBasket()
  private readonly longBench = workbench(8.05, 4.17)
  private readonly deepBench = workbench(4.19, 7.85)
  private readonly models = makeFruitModels()
  private readonly rings: Mesh<RingGeometry, MeshBasicMaterial>[] = []
  private readonly helpRing = new Mesh(new RingGeometry(0.39, 0.435, 32), new MeshBasicMaterial({ color: helpColor }))
  private readonly observer: ResizeObserver
  private readonly motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  private readonly flights = new Map<number, Flight>()
  private pieces: FruitPiece[] = []
  private stash: readonly number[] = []
  private width = 1
  private height = 1
  private target = 1
  private wide = false
  private hint = false
  private frame = 0
  private liftedAt?: number
  private pausedAt?: number

  constructor(private readonly stage: HTMLElement) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    this.renderer.toneMapping = ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.06
    this.renderer.domElement.setAttribute('aria-hidden', 'true')
    stage.prepend(this.renderer.domElement)

    this.scene.add(new HemisphereLight(0xfff8e5, 0x9e9678, 1.5))
    const sun = new DirectionalLight(0xffe0b1, 2.55)
    sun.position.set(-3.7, 7.3, 2)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.left = sun.shadow.camera.bottom = -6.4
    sun.shadow.camera.right = sun.shadow.camera.top = 6.4
    sun.shadow.camera.far = 19
    sun.shadow.normalBias = 0.027
    sun.shadow.bias = -0.0002
    const ground = new Mesh(new PlaneGeometry(100, 100), new ShadowMaterial({ color: 0x3d2013, opacity: 0.38 }))
    ground.rotateX(-Math.PI / 2)
    ground.position.y = -1.27
    ground.receiveShadow = true
    this.scene.add(sun, ground, this.longBench, this.deepBench, this.crate, this.basket, this.helpRing)

    const ring = new RingGeometry(0.225, 0.251, 32)
    for (let index = 0; index < 9; index++) {
      const slot = new Mesh(ring, new MeshBasicMaterial({ color: slotColor }))
      slot.rotation.x = -Math.PI / 2
      this.rings.push(slot)
      this.basket.add(slot)
    }
    this.helpRing.rotateX(-Math.PI / 2)
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(stage)
    this.resize()
  }

  order(fruit: Fruit, target: number, buttons: HTMLButtonElement[]) {
    this.scene.remove(...this.pieces.map(piece => piece.model))
    this.flights.clear()
    this.liftedAt = undefined
    this.basket.position.y = 0
    this.stash = []
    this.hint = false
    this.target = target
    this.pieces = buttons.map((button, index) => {
      const model = this.models[fruit].clone()
      model.rotation.y = (index % 5 - 2) * 0.15
      this.scene.add(model)
      return { model, button }
    })
    this.place(true)
  }

  fill(stash: readonly number[]) {
    this.stash = stash
    this.hint = false
    this.place(this.motion.matches)
  }

  guide() {
    this.hint = true
    this.updateRings()
    this.render()
  }

  deliver() {
    if (this.motion.matches) return
    this.liftedAt = performance.now()
    if (!this.frame) this.frame = requestAnimationFrame(this.animate)
  }

  setPaused(paused: boolean) {
    if (paused && this.pausedAt === undefined) {
      this.pausedAt = performance.now()
      cancelAnimationFrame(this.frame)
      this.frame = 0
    } else if (!paused && this.pausedAt !== undefined) {
      const elapsed = performance.now() - this.pausedAt
      this.pausedAt = undefined
      for (const flight of this.flights.values()) flight.start += elapsed
      if (this.liftedAt !== undefined) this.liftedAt += elapsed
      if (this.flights.size || this.liftedAt !== undefined) this.frame = requestAnimationFrame(this.animate)
    }
  }

  dispose() {
    this.observer.disconnect()
    cancelAnimationFrame(this.frame)
    this.renderer.dispose()
  }

  private resize() {
    const { clientWidth, clientHeight } = this.stage
    if (!clientWidth || !clientHeight) return
    this.width = clientWidth
    this.height = clientHeight
    const aspect = clientWidth / clientHeight
    this.wide = aspect >= 1.3
    this.camera.position.set(this.wide ? 1.28 : 0, 10.4, this.wide ? 7.0 : 6.05)
    this.camera.lookAt(0, -0.18, 0)
    this.camera.updateMatrixWorld()
    const viewHeight = Math.max(this.wide ? 5.55 : 7.8, (this.wide ? 9.42 : 4.72) / aspect)
    this.camera.left = -viewHeight * aspect / 2
    this.camera.right = viewHeight * aspect / 2
    this.camera.top = viewHeight / 2
    this.camera.bottom = -viewHeight / 2
    this.camera.updateProjectionMatrix()
    this.crate.position.set(this.wide ? -1.98 : 0, 0, this.wide ? -0.12 : -1.92)
    this.basket.position.set(this.wide ? 1.98 : 0, 0, this.wide ? 0.12 : 1.92)
    this.longBench.visible = this.wide
    this.deepBench.visible = !this.wide
    this.renderer.setSize(clientWidth, clientHeight, false)
    this.place(true)
  }

  private cell(index: number, total: number) {
    const row = Math.floor(index / 3)
    const rowSize = Math.min(3, total - row * 3)
    return new Vector3((index % 3 - (rowSize - 1) / 2) * 0.98, 0.273, (row - (Math.ceil(total / 3) - 1) / 2) * 0.98)
  }

  private place(instant: boolean) {
    const now = performance.now()
    const cells = Math.max(this.stash.length, this.target)
    const targetSize = Math.max(44, Math.min(72, this.width / (this.camera.right - this.camera.left) * 0.82))
    for (const [index, { model, button }] of this.pieces.entries()) {
      const contents = this.stash.indexOf(index)
      const position = contents === -1
        ? this.cell(index, this.pieces.length).add(this.crate.position)
        : this.cell(contents, cells).add(this.basket.position)
      if (instant) {
        this.flights.delete(index)
        model.position.copy(position)
      } else if (!(this.flights.get(index)?.to ?? model.position).equals(position)) {
        this.flights.set(index, { from: model.position.clone(), to: position, start: now })
      }
      const center = position.clone()
      center.y += 0.24
      center.project(this.camera)
      button.style.left = `${(center.x + 1) * this.width / 2}px`
      button.style.top = `${(1 - center.y) * this.height / 2}px`
      button.style.width = button.style.height = `${targetSize}px`
    }
    this.updateRings()
    this.render()
    if (this.flights.size && !this.frame) this.frame = requestAnimationFrame(this.animate)
  }

  private updateRings() {
    const cells = Math.max(this.stash.length, this.target)
    for (const [index, ring] of this.rings.entries()) {
      ring.visible = index < cells && (index >= this.stash.length || index >= this.target)
      if (!ring.visible) continue
      ring.position.copy(this.cell(index, cells))
      ring.position.y = 0.265
      ring.material.color.copy(index >= this.target ? excessColor : this.hint && index === this.stash.length ? helpColor : slotColor)
      ring.scale.setScalar(this.hint && index === this.stash.length ? 1.37 : 1)
    }
    const available = this.pieces.findIndex((_, index) => !this.stash.includes(index))
    this.helpRing.visible = this.hint && available >= 0 && this.stash.length < this.target
    if (this.helpRing.visible) {
      this.helpRing.position.copy(this.cell(available, this.pieces.length).add(this.crate.position))
      this.helpRing.position.y = 0.239
    }
  }

  private render() {
    this.renderer.render(this.scene, this.camera)
  }

  private animate = (now: number) => {
    this.frame = 0
    for (const [index, flight] of this.flights) {
      const progress = Math.min(1, (now - flight.start) / 390)
      const position = this.pieces[index].model.position
      position.lerpVectors(flight.from, flight.to, progress * progress * (3 - 2 * progress))
      position.y += 1.12 * Math.sin(Math.PI * progress)
      if (progress === 1) this.flights.delete(index)
    }
    if (this.liftedAt !== undefined) {
      const progress = Math.min(1, (now - this.liftedAt) / 490)
      const lift = 0.29 * Math.sin(Math.PI * progress)
      const delta = lift - this.basket.position.y
      this.basket.position.y = lift
      for (const index of this.stash) this.pieces[index].model.position.y += delta
      if (progress === 1) this.liftedAt = undefined
    }
    this.render()
    if (this.flights.size || this.liftedAt !== undefined) this.frame = requestAnimationFrame(this.animate)
  }
}
