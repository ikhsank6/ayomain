import {
  ACESFilmicToneMapping, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh,
  PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer,
} from 'three'
import {
  KART_PALETTES, makeBanana, makeBoostPad, makeItemCrate, makeKart, makeStar, makeTrackWorld,
} from './models'
import { computeLapDelta, createCircuit, projectOnTrack, sampleAt, TRACK_HALF_WIDTH } from './track'

export type Powerup = 'rocket' | 'shield' | 'banana'

export interface HudSnapshot {
  lap: number
  totalLaps: number
  rank: number
  totalKarts: number
  stars: number
  speedRatio: number
  item: Powerup | null
  driftCharge: number
  countdown: string
  banner: string
  dots: { x: number; y: number; isPlayer: boolean; color: string }[]
}

export interface RaceCallbacks {
  onHud(snapshot: HudSnapshot): void
  onVoice(text: string, clip: string): void
  onLapDone(lap: number): void
  onFinish(result: { rank: number; stars: number; score: number; accuracy: number }): void
  onTone(freq: number, duration?: number): void
}

interface KartState {
  isPlayer: boolean
  name: string
  mesh: ReturnType<typeof makeKart>
  x: number
  y: number
  z: number
  vy: number
  yaw: number
  speed: number
  s: number
  lap: number
  hintIndex: number
  lateralGoal: number
  baseMaxSpeed: number
  turboTimer: number
  shieldTimer: number
  spinTimer: number
  driftDir: number
  driftCharge: number
  item: Powerup | null
  stars: number
  finishedLap3: boolean
}

const TOTAL_LAPS = 3
const BASE_MAX_SPEED = 27

export function createRaceEngine(host: HTMLElement, callbacks: RaceCallbacks) {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08
  renderer.domElement.setAttribute('aria-hidden', 'true')
  host.prepend(renderer.domElement)

  const scene = new Scene()
  scene.background = new Color(0x88d4f2)
  scene.fog = new Fog(0x9ee0f2, 55, 165)

  const camera = new PerspectiveCamera(58, 16 / 9, 0.2, 240)
  scene.add(new HemisphereLight(0xfff8e5, 0x6ea66c, 1.55))
  const sun = new DirectionalLight(0xffe6ba, 2.2)
  sun.position.set(24, 48, 32)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.left = sun.shadow.camera.bottom = -42
  sun.shadow.camera.right = sun.shadow.camera.top = 42
  sun.shadow.camera.far = 140
  scene.add(sun)

  const circuit = createCircuit()
  const trackWorld = makeTrackWorld(circuit)
  scene.add(trackWorld)

  // Boost pads
  const boostPads = circuit.boostPads.map(pad => {
    const sample = sampleAt(circuit, pad.s)
    const mesh = makeBoostPad()
    const pos = sample.pos.clone().addScaledVector(sample.right, pad.lateral)
    mesh.position.set(pos.x, 0, pos.z)
    mesh.rotation.y = Math.atan2(sample.tangent.x, sample.tangent.z)
    scene.add(mesh)
    return { x: pos.x, z: pos.z, mesh }
  })

  // Item crates
  const crates = circuit.itemRows.flatMap(row =>
    row.laterals.map(lat => {
      const sample = sampleAt(circuit, row.s)
      const pos = sample.pos.clone().addScaledVector(sample.right, lat)
      const mesh = makeItemCrate()
      mesh.position.set(pos.x, 0.95, pos.z)
      scene.add(mesh)
      return { x: pos.x, z: pos.z, mesh, cooldown: 0 }
    }),
  )

  // Collectible stars
  const stars = circuit.stars.map(st => {
    const sample = sampleAt(circuit, st.s)
    const pos = sample.pos.clone().addScaledVector(sample.right, st.lateral)
    const mesh = makeStar()
    mesh.position.set(pos.x, 0.85, pos.z)
    scene.add(mesh)
    return { x: pos.x, z: pos.z, mesh, cooldown: 0 }
  })

  // Dropped bananas
  const bananas: { x: number; z: number; mesh: Group; grace: number }[] = []

  // Minimap normalization bounds across circuit samples
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
  for (const sample of circuit.samples) {
    minX = Math.min(minX, sample.pos.x); maxX = Math.max(maxX, sample.pos.x)
    minZ = Math.min(minZ, sample.pos.z); maxZ = Math.max(maxZ, sample.pos.z)
  }
  const mapPad = 12
  minX -= mapPad; maxX += mapPad; minZ -= mapPad; maxZ += mapPad
  const circuitSvgPoints = circuit.samples.map(sample =>
    `${((sample.pos.x - minX) / (maxX - minX) * 100).toFixed(1)},${((sample.pos.z - minZ) / (maxZ - minZ) * 100).toFixed(1)}`,
  ).join(' ')

  // Karts
  let selectedRacer = 0
  function orderPalettes(choice: number) {
    return [KART_PALETTES[choice], ...KART_PALETTES.filter((_, idx) => idx !== choice)]
  }
  const ordered = orderPalettes(selectedRacer)
  const karts: KartState[] = ordered.map((palette, index) => {
    const mesh = makeKart(palette)
    scene.add(mesh.root)
    return {
      isPlayer: index === 0,
      name: palette.label,
      mesh,
      x: 0,
      y: 0,
      z: 0,
      vy: 0,
      yaw: 0,
      speed: 0,
      s: 0,
      lap: 1,
      hintIndex: 0,
      lateralGoal: [-2.1, 2.1, -2.1, 2.1][index],
      baseMaxSpeed: [BASE_MAX_SPEED, BASE_MAX_SPEED * 0.96, BASE_MAX_SPEED * 0.92, BASE_MAX_SPEED * 0.88][index],
      turboTimer: 0,
      shieldTimer: 0,
      spinTimer: 0,
      driftDir: 0,
      driftCharge: 0,
      item: null,
      stars: 0,
      finishedLap3: false,
    }
  })

  function setRacer(choice: number) {
    if (phase !== 'idle' || choice === selectedRacer || !KART_PALETTES[choice]) return
    selectedRacer = choice
    const nextPalettes = orderPalettes(choice)
    karts.forEach((kart, index) => {
      const prevRoot = kart.mesh.root
      scene.remove(prevRoot)
      const palette = nextPalettes[index]
      const mesh = makeKart(palette)
      mesh.root.position.copy(prevRoot.position)
      mesh.root.rotation.copy(prevRoot.rotation)
      scene.add(mesh.root)
      kart.mesh = mesh
      kart.name = palette.label
    })
  }

  function resetGrid() {
    for (const b of bananas) scene.remove(b.mesh)
    bananas.length = 0
    for (const c of crates) { c.cooldown = 0; c.mesh.visible = true }
    for (const st of stars) { st.cooldown = 0; st.mesh.visible = true }

    karts.forEach((kart, index) => {
      const startS = circuit.totalLength - (3 + index * 3.2)
      const sample = sampleAt(circuit, startS)
      const lat = index % 2 === 0 ? -2.0 : 2.0
      const pos = sample.pos.clone().addScaledVector(sample.right, lat)
      kart.x = pos.x
      kart.y = 0
      kart.z = pos.z
      kart.vy = 0
      kart.yaw = Math.atan2(sample.tangent.x, sample.tangent.z)
      kart.speed = 0
      kart.s = startS
      kart.lap = 0 // Crosses start line into lap 1!
      kart.hintIndex = circuit.samples.length - 2
      kart.turboTimer = 0
      kart.shieldTimer = 0
      kart.spinTimer = 0
      kart.driftDir = 0
      kart.driftCharge = 0
      kart.item = null
      kart.stars = 0
      kart.finishedLap3 = false
      kart.mesh.root.position.set(kart.x, 0, kart.z)
      kart.mesh.root.rotation.set(0, kart.yaw, 0)
      kart.mesh.flames.visible = false
      kart.mesh.sparks.visible = false
      kart.mesh.shield.visible = false
      kart.mesh.chassis.position.y = 0
    })
  }
  resetGrid()

  const input = { left: false, right: false, gas: false, brake: false, drift: false }
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let phase: 'idle' | 'countdown' | 'racing' | 'finished' = 'idle'
  let paused = false
  let countdownTimer = 0
  let lastCountStep = 4
  let bannerText = ''
  let bannerTimer = 0
  let finishDelay = 0
  let simTime = 0
  let raf = 0
  let lastTime = 0

  const camPos = new Vector3()
  const camTarget = new Vector3()

  function resize() {
    const w = host.clientWidth || 1
    const h = host.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()

  function showBanner(text: string, seconds = 1.8) {
    bannerText = text
    bannerTimer = seconds
  }

  function triggerDriftHop() {
    const player = karts[0]
    if (phase !== 'racing' || paused || player.spinTimer > 0) return
    if (player.y <= 0.02) {
      player.vy = 5.2
      callbacks.onTone(440, 0.09)
    }
    if (!player.driftDir && (input.left || input.right) && player.speed > 10) {
      player.driftDir = input.left ? 1 : -1
      player.driftCharge = 0
    }
  }

  function releaseDrift() {
    const player = karts[0]
    if (player.driftDir) {
      if (player.driftCharge >= 0.7) {
        player.turboTimer = Math.max(player.turboTimer, 1.25)
        showBanner('DRIFT TURBO!', 1.1)
        callbacks.onTone(680, 0.18)
      }
      player.driftDir = 0
      player.driftCharge = 0
    }
  }

  function usePlayerItem() {
    const player = karts[0]
    if (phase !== 'racing' || paused || !player.item) return
    const item = player.item
    player.item = null

    if (item === 'rocket') {
      player.turboTimer = Math.max(player.turboTimer, 2.3)
      player.shieldTimer = Math.max(player.shieldTimer, 2.3)
      showBanner('ROKET TURBO!', 1.4)
      callbacks.onVoice('Turbo! Wus!', 'turbo')
      callbacks.onTone(760, 0.25)
    } else if (item === 'shield') {
      player.shieldTimer = Math.max(player.shieldTimer, 5.5)
      player.turboTimer = Math.max(player.turboTimer, 0.9)
      showBanner('PERISAI BINTANG!', 1.4)
      callbacks.onTone(620, 0.2)
    } else if (item === 'banana') {
      const bx = player.x - Math.sin(player.yaw) * 2.1
      const bz = player.z - Math.cos(player.yaw) * 2.1
      const mesh = makeBanana()
      mesh.position.set(bx, 0, bz)
      scene.add(mesh)
      bananas.push({ x: bx, z: bz, mesh, grace: 0.6 })
      showBanner('PISANG DILEMPAR!', 1.0)
      callbacks.onTone(350, 0.12)
    }
  }

  function startRace() {
    resetGrid()
    phase = 'countdown'
    countdownTimer = 3.2
    lastCountStep = 4
    bannerText = ''
    bannerTimer = 0
  }

  function computeRanks() {
    const sorted = [...karts].sort((a, b) => {
      const pa = a.lap * circuit.totalLength + a.s
      const pb = b.lap * circuit.totalLength + b.s
      return pb - pa
    })
    return sorted.indexOf(karts[0]) + 1
  }

  function updateKartPhysics(kart: KartState, dt: number) {
    if (kart.turboTimer > 0) kart.turboTimer = Math.max(0, kart.turboTimer - dt)
    if (kart.shieldTimer > 0) kart.shieldTimer = Math.max(0, kart.shieldTimer - dt)

    if (kart.spinTimer > 0) {
      kart.spinTimer = Math.max(0, kart.spinTimer - dt)
      kart.speed = Math.max(0, kart.speed - 22 * dt)
      kart.mesh.chassis.rotation.y += dt * 11
    } else {
      kart.mesh.chassis.rotation.y = 0
      let steer = 0
      let throttle = 1 // Auto-gas by default so 3-5yo and mobile players drive smoothly!

      if (kart.isPlayer) {
        if (input.left) steer += 1
        if (input.right) steer -= 1
        if (input.brake) throttle = -0.35
        else if (input.gas) throttle = 1.06

        // Drift boost charging
        if (input.drift && kart.driftDir) {
          steer = kart.driftDir * 1.15 + steer * 0.45
          kart.driftCharge = Math.min(1, kart.driftCharge + dt / 0.72)
        } else if (!input.drift && kart.driftDir) {
          releaseDrift()
        }
      } else {
        const lookAhead = sampleAt(circuit, kart.s + 7.5)
        const targetPos = lookAhead.pos.clone().addScaledVector(lookAhead.right, kart.lateralGoal)
        const desiredYaw = Math.atan2(targetPos.x - kart.x, targetPos.z - kart.z)
        let diff = desiredYaw - kart.yaw
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        steer = Math.max(-1, Math.min(1, diff * 1.85))
        // Friendly rubber-banding relative to player progress
        const playerProg = karts[0].lap * circuit.totalLength + karts[0].s
        const aiProg = kart.lap * circuit.totalLength + kart.s
        const gap = playerProg - aiProg
        throttle = gap > 22 ? 1.1 : gap < -22 ? 0.84 : 0.98
      }

      const proj = projectOnTrack(circuit, kart.x, kart.z, kart.hintIndex)
      const offRoad = Math.abs(proj.lateral) > TRACK_HALF_WIDTH
      const turboMul = kart.turboTimer > 0 ? 1.44 : kart.shieldTimer > 0 ? 1.14 : 1.0
      const targetSpeed = Math.max(-6, kart.baseMaxSpeed * throttle * turboMul * (offRoad ? 0.74 : 1.0))

      const accel = targetSpeed > kart.speed ? 22 : 16
      kart.speed += Math.sign(targetSpeed - kart.speed) * Math.min(Math.abs(targetSpeed - kart.speed), accel * dt)
      kart.yaw += steer * (kart.driftDir ? 2.45 : 2.1) * dt * Math.min(1, Math.abs(kart.speed) / 8 + 0.35)

      kart.x += Math.sin(kart.yaw) * kart.speed * dt
      kart.z += Math.cos(kart.yaw) * kart.speed * dt

      // Soft track cushion so nobody gets stuck off-road
      const nextProj = projectOnTrack(circuit, kart.x, kart.z, proj.index)
      const deltaLap = computeLapDelta(kart.s, nextProj.s, circuit.totalLength)
      kart.lap += deltaLap
      kart.s = nextProj.s
      kart.hintIndex = nextProj.index

      const maxLat = TRACK_HALF_WIDTH + 2.0
      if (Math.abs(nextProj.lateral) > maxLat) {
        const clamped = Math.sign(nextProj.lateral) * maxLat
        const corrected = nextProj.sample.pos.clone().addScaledVector(nextProj.sample.right, clamped)
        kart.x = corrected.x
        kart.z = corrected.z
        const trackYaw = Math.atan2(nextProj.sample.tangent.x, nextProj.sample.tangent.z)
        let yawDiff = trackYaw - kart.yaw
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2
        kart.yaw += yawDiff * 0.28
      }

      // Visual wheel spin, steer, chassis lean, and driver pose
      for (const wheel of kart.mesh.wheels) wheel.rotation.x += kart.speed * dt * 2.2
      for (const front of kart.mesh.frontSteers) front.rotation.y = steer * 0.38
      kart.mesh.steeringWheel.rotation.z = -steer * 0.45
      kart.mesh.driverHead.rotation.y += (steer * 0.32 - kart.mesh.driverHead.rotation.y) * Math.min(1, dt * 10)
      kart.mesh.driverHead.rotation.z = -steer * 0.08
      kart.mesh.arms.rotation.z = -steer * 0.14
      kart.mesh.chassis.rotation.z = -steer * 0.11
      kart.mesh.chassis.position.y = Math.sin(simTime * 18 + kart.s) * (kart.speed > 5 ? 0.015 : 0)
    }

    // Hop gravity
    if (kart.y > 0 || kart.vy > 0) {
      kart.vy -= 18 * dt
      kart.y += kart.vy * dt
      if (kart.y <= 0) { kart.y = 0; kart.vy = 0 }
    }

    kart.mesh.root.position.set(kart.x, kart.y, kart.z)
    kart.mesh.root.rotation.set(0, kart.yaw, 0)
    kart.mesh.flames.visible = kart.turboTimer > 0 || (kart.driftDir !== 0 && kart.driftCharge >= 0.7)
    if (kart.mesh.flames.visible) {
      kart.mesh.flames.scale.setScalar(0.85 + Math.sin(simTime * 35) * 0.22)
    }
    kart.mesh.sparks.visible = kart.driftDir !== 0 && kart.y <= 0.05
    if (kart.mesh.sparks.visible) {
      kart.mesh.sparks.scale.setScalar(0.8 + kart.driftCharge * 0.55 + Math.sin(simTime * 42) * 0.18)
    }
    kart.mesh.shield.visible = kart.shieldTimer > 0
    if (kart.mesh.shield.visible) kart.mesh.shield.rotation.y += dt * 3

    // Check boost pads
    for (const pad of boostPads) {
      if ((kart.x - pad.x) ** 2 + (kart.z - pad.z) ** 2 < 2.3 ** 2) {
        if (kart.isPlayer && kart.turboTimer < 0.8) {
          showBanner('TURBO!', 1.0)
          callbacks.onVoice('Turbo! Wus!', 'turbo')
          callbacks.onTone(720, 0.18)
        }
        kart.turboTimer = Math.max(kart.turboTimer, 1.45)
      }
    }

    // Check item crates
    for (const crate of crates) {
      if (crate.cooldown <= 0 && (kart.x - crate.x) ** 2 + (kart.z - crate.z) ** 2 < 1.9 ** 2) {
        crate.cooldown = 4.2
        crate.mesh.visible = false
        if (kart.isPlayer) {
          const choices: Powerup[] = ['rocket', 'shield', 'banana']
          const picked = choices[Math.floor(Math.random() * choices.length)]
          kart.item = picked
          callbacks.onTone(587, 0.14)
          if (picked === 'rocket') callbacks.onVoice('Dapat roket turbo!', 'item-rocket')
          else if (picked === 'shield') callbacks.onVoice('Dapat perisai bintang!', 'item-shield')
          else callbacks.onVoice('Dapat kulit pisang!', 'item-banana')
        }
      }
    }

    // Check stars
    if (kart.isPlayer) {
      for (const st of stars) {
        if (st.cooldown <= 0 && (kart.x - st.x) ** 2 + (kart.z - st.z) ** 2 < 1.8 ** 2) {
          st.cooldown = 8.0
          st.mesh.visible = false
          kart.stars++
          callbacks.onTone(880, 0.08)
          if (kart.stars % 5 === 0) {
            kart.turboTimer = Math.max(kart.turboTimer, 0.9)
            showBanner('5 BINTANG! TURBO!', 1.0)
          }
        }
      }
    }

    // Check bananas
    for (let i = bananas.length - 1; i >= 0; i--) {
      const b = bananas[i]
      if (b.grace > 0) continue
      if ((kart.x - b.x) ** 2 + (kart.z - b.z) ** 2 < 1.6 ** 2) {
        scene.remove(b.mesh)
        bananas.splice(i, 1)
        if (kart.shieldTimer <= 0) {
          kart.spinTimer = 0.95
          if (kart.isPlayer) {
            showBanner('TERPELESET!', 1.0)
            callbacks.onTone(220, 0.22)
          }
        }
      }
    }
  }

  function step(now: number) {
    raf = requestAnimationFrame(step)
    if (paused) { lastTime = now; return }
    const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016
    lastTime = now
    simTime += dt

    for (const c of crates) {
      if (c.cooldown > 0) {
        c.cooldown -= dt
        if (c.cooldown <= 0) c.mesh.visible = true
      }
      if (c.mesh.visible && !reduceMotion.matches) {
        c.mesh.rotation.y += dt * 1.9
        c.mesh.position.y = 0.95 + Math.sin(simTime * 3 + c.x) * 0.14
      }
    }
    for (const st of stars) {
      if (st.cooldown > 0) {
        st.cooldown -= dt
        if (st.cooldown <= 0) st.mesh.visible = true
      }
      if (st.mesh.visible && !reduceMotion.matches) st.mesh.rotation.y += dt * 2.4
    }
    for (let i = bananas.length - 1; i >= 0; i--) {
      if (bananas[i].grace > 0) bananas[i].grace -= dt
    }

    if (bannerTimer > 0) {
      bannerTimer -= dt
      if (bannerTimer <= 0) bannerText = ''
    }

    const player = karts[0]
    let countdownText = ''

    if (phase === 'idle') {
      const angle = reduceMotion.matches ? 0.55 : simTime * 0.42
      camPos.set(player.x + Math.sin(angle) * 5.2, 2.55, player.z + Math.cos(angle) * 5.2)
      camTarget.set(player.x, 0.86, player.z + 0.12)
      camera.position.copy(camPos)
      camera.lookAt(camTarget)
      player.mesh.driverHead.rotation.y = reduceMotion.matches ? 0 : Math.sin(simTime * 1.8) * 0.14
    } else if (phase === 'countdown') {
      countdownTimer -= dt
      const sec = Math.ceil(countdownTimer)
      if (sec < lastCountStep && sec >= 1) {
        lastCountStep = sec
        callbacks.onTone(440, 0.12)
        callbacks.onVoice(`${sec}!`, `countdown-${sec}`)
      }
      countdownText = sec >= 1 ? String(sec) : 'MULAI!'
      if (countdownTimer <= 0) {
        phase = 'racing'
        callbacks.onTone(880, 0.25)
        callbacks.onVoice('Ayo melaju!', 'go')
        showBanner('MELAJU!', 1.2)
      }
      const back = new Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw))
      camera.position.set(player.x + back.x * 7.2, 3.6, player.z + back.z * 7.2)
      camera.lookAt(player.x, 1.1, player.z)
    } else if (phase === 'racing') {
      const prevLap = Math.max(1, player.lap)
      for (const kart of karts) updateKartPhysics(kart, dt)

      // Soft kart-to-kart bump separation
      for (let i = 0; i < karts.length; i++) {
        for (let j = i + 1; j < karts.length; j++) {
          const dx = karts[j].x - karts[i].x
          const dz = karts[j].z - karts[i].z
          const d = Math.hypot(dx, dz)
          if (d > 0.01 && d < 1.65) {
            const push = (1.65 - d) * 0.5
            karts[i].x -= (dx / d) * push; karts[i].z -= (dz / d) * push
            karts[j].x += (dx / d) * push; karts[j].z += (dz / d) * push
          }
        }
      }

      const currentLap = Math.max(1, player.lap)
      if (currentLap > prevLap && currentLap <= TOTAL_LAPS) {
        callbacks.onLapDone(prevLap)
        if (currentLap === 2) {
          showBanner('PUTARAN 2!', 1.8)
          callbacks.onVoice('Putaran kedua! Terus melaju!', 'lap-2')
        } else if (currentLap === 3) {
          showBanner('PUTARAN TERAKHIR!', 2.0)
          callbacks.onVoice('Putaran terakhir! Ayo ke garis finis!', 'lap-3')
        }
        callbacks.onTone(660, 0.2)
      }

      if (player.lap > TOTAL_LAPS && !player.finishedLap3) {
        player.finishedLap3 = true
        callbacks.onLapDone(TOTAL_LAPS)
        const rank = computeRanks()
        phase = 'finished'
        finishDelay = 1.6
        const score = Math.max(300, 600 - (rank - 1) * 75)
        const accuracy = rank === 1 ? 1 : rank === 2 ? 0.85 : 0.7
        showBanner(rank === 1 ? 'JUARA 1! 🏆' : `FINIS POSISI ${rank}!`, 3.0)
        if (rank === 1) callbacks.onVoice('Hore! Kamu juara satu!', 'win')
        else if (rank === 2) callbacks.onVoice('Hebat! Kamu finis posisi dua!', 'finish-2')
        else callbacks.onVoice('Bagus! Kamu berhasil sampai garis finis!', 'finish-3')
        callbacks.onTone(523, 0.14)
        setTimeout(() => {
          if (phase === 'finished') callbacks.onFinish({ rank, stars: player.stars, score, accuracy })
        }, finishDelay * 1000)
      }

      // Smooth 3rd-person chase camera with turbo FOV kick
      const desiredFov = player.turboTimer > 0 ? 66 : 58
      camera.fov += (desiredFov - camera.fov) * Math.min(1, dt * 7)
      camera.updateProjectionMatrix()

      const backX = -Math.sin(player.yaw)
      const backZ = -Math.cos(player.yaw)
      camPos.set(player.x + backX * 7.4, 3.65 + player.y * 0.4, player.z + backZ * 7.4)
      camTarget.set(player.x + Math.sin(player.yaw) * 4.5, 1.15, player.z + Math.cos(player.yaw) * 4.5)
      camera.position.lerp(camPos, Math.min(1, dt * 11))
      camera.lookAt(camTarget)
    } else if (phase === 'finished') {
      updateKartPhysics(player, dt * 0.5)
      const backX = -Math.sin(player.yaw)
      const backZ = -Math.cos(player.yaw)
      camera.position.lerp(new Vector3(player.x + backX * 6.5, 3.4, player.z + backZ * 6.5), Math.min(1, dt * 6))
      camera.lookAt(player.x, 1.0, player.z)
    }

    renderer.render(scene, camera)

    callbacks.onHud({
      lap: Math.min(TOTAL_LAPS, Math.max(1, player.lap)),
      totalLaps: TOTAL_LAPS,
      rank: computeRanks(),
      totalKarts: karts.length,
      stars: player.stars,
      speedRatio: Math.min(1, Math.max(0, player.speed / (BASE_MAX_SPEED * 1.4))),
      item: player.item,
      driftCharge: player.driftCharge,
      countdown: countdownText,
      banner: bannerText,
      dots: karts.map((kart, idx) => ({
        x: ((kart.x - minX) / (maxX - minX)) * 100,
        y: ((kart.z - minZ) / (maxZ - minZ)) * 100,
        isPlayer: idx === 0,
        color: `#${orderPalettes(selectedRacer)[idx].body.toString(16).padStart(6, '0')}`,
      })),
    })
  }

  raf = requestAnimationFrame(step)

  return {
    circuitSvgPoints,
    startRace,
    setRacer,
    setPaused(value: boolean) { paused = value },
    setInput(key: keyof typeof input, down: boolean) {
      if (key === 'drift') {
        if (down && !input.drift) triggerDriftHop()
        else if (!down && input.drift) releaseDrift()
      }
      input[key] = down
    },
    useItem: usePlayerItem,
    dispose() {
      cancelAnimationFrame(raf)
      observer.disconnect()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
