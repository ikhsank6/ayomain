<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Compass, Footprints, Gamepad2, Keyboard, MapPin, Play, RotateCcw } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import { places, type Place } from '../lib/world/places'
import type { Direction, Marker, WorldControls } from '../lib/world/scene'
import '../styles/landing.css'

const router = useRouter()
const map = ref<HTMLDivElement>()
const markers = shallowRef<Marker[]>([])
const avatarMarker = shallowRef<Marker>()
const nearby = shallowRef<Place>()
const state = ref<'loading' | 'ready' | 'fallback'>('loading')
const choices = ref<HTMLElement>()
let world: WorldControls | undefined
let disposed = false
const directions = [
  { id: 'up', title: 'Jalan ke atas', icon: ArrowUp },
  { id: 'left', title: 'Jalan ke kiri', icon: ArrowLeft },
  { id: 'down', title: 'Jalan ke bawah', icon: ArrowDown },
  { id: 'right', title: 'Jalan ke kanan', icon: ArrowRight },
] as const

function gameRoute(place: Place) {
  return { path: '/main/' + place.slug, state: { fromWorld: true } }
}

function enter(place: Place) {
  void router.push(gameRoute(place))
}

function fallback() {
  world?.dispose()
  world = undefined
  nearby.value = undefined
  state.value = 'fallback'
}

onMounted(async () => {
  try {
    const { mountWorld } = await import('../lib/world/scene')
    if (disposed || !map.value) return
    world = mountWorld(map.value, {
      layout: points => { markers.value = points },
      avatarMarker: marker => { avatarMarker.value = marker },
      nearby: place => { nearby.value = place },
      enter,
      unavailable: fallback,
    })
    state.value = 'ready'
  } catch {
    if (!disposed) fallback()
  }
})
onBeforeUnmount(() => { disposed = true; world?.dispose() })

function explore() {
  if (world) world.explore()
  else choices.value?.querySelector('a')?.focus()
}

function hold(event: PointerEvent, direction: Direction) {
  if (event.button !== 0) return
  const button = event.currentTarget as HTMLButtonElement
  button.setPointerCapture(event.pointerId)
  world?.move(direction, true)
}

</script>

<template>
  <div class="play-lobby">
    <section class="world-frame" :class="'world-frame--' + state" aria-labelledby="lobby-title">
      <div ref="map" class="world-map"></div>
      <div class="world-intro">
        <h1 id="lobby-title">Pulau <span>AyoMain!</span></h1>
        <p v-if="state === 'fallback'">Pilih tempat yang mau kamu kunjungi.</p>
        <p v-else>Jelajahi pulau dan pilih tempat untuk mulai bermain.</p>
        <button class="world-start" type="button" @click="explore">
          <Compass :size="20" aria-hidden="true" /> {{ state === 'fallback' ? 'Pilih game' : 'Jelajahi pulau' }}
        </button>
      </div>

      <nav v-if="state === 'ready' && markers.length" class="world-pins" aria-label="Tempat bermain di pulau">
        <RouterLink
          v-for="(place, index) in places" :key="place.slug"
          :to="gameRoute(place)" :aria-label="'Mainkan ' + place.game.title"
          class="world-pin" :class="['world-pin--' + place.color, { 'world-pin--near': nearby === place }]"
          :style="{ left: markers[index]?.x + '%', top: markers[index]?.y + '%' }"
        >
          <span class="world-pin-icon" aria-hidden="true">{{ place.symbol }}</span>
          <span>{{ place.name }}</span>
          <Play class="world-pin-play" :size="13" fill="currentColor" aria-hidden="true" />
        </RouterLink>
      </nav>

      <template v-if="state === 'ready'">
        <span v-if="avatarMarker" class="world-avatar" :style="{ left: avatarMarker.x + '%', top: avatarMarker.y + '%' }" aria-hidden="true">Kamu</span>
        <div class="world-controls">
          <div class="world-dpad" role="group" aria-label="Arah berjalan">
            <button
              v-for="item in directions" :key="item.id" type="button"
              :class="'world-key--' + item.id" :aria-label="item.title"
              @pointerdown="hold($event, item.id)" @lostpointercapture="world?.move(item.id, false)"
              @click="world?.step(item.id)"
            ><component :is="item.icon" :size="17" aria-hidden="true" /></button>
          </div>
          <p><Keyboard :size="15" aria-hidden="true" /> <span>WASD atau panah</span></p>
        </div>

        <RouterLink v-if="nearby" class="world-enter" :to="gameRoute(nearby)">
          <Play :size="17" fill="currentColor" aria-hidden="true" /> Masuk {{ nearby.name }} <kbd>Enter</kbd>
        </RouterLink>
        <button class="world-reset" type="button" aria-label="Kembali ke titik awal" title="Kembali ke titik awal" @click="world?.reset()">
          <RotateCcw :size="19" aria-hidden="true" />
        </button>
      </template>

      <div v-else-if="state === 'loading'" class="world-status" role="status">Menyiapkan pulau…</div>
      <nav v-else class="world-fallback" aria-label="Tempat bermain di pulau">
        <RouterLink v-for="place in places" :key="place.slug" :to="gameRoute(place)" :aria-label="'Mainkan ' + place.game.title">
          <img :src="place.game.thumbnail_url" alt="" width="620" height="620">
          <span>{{ place.name }} <Play :size="16" fill="currentColor" aria-hidden="true" /></span>
        </RouterLink>
      </nav>
    </section>

    <section ref="choices" class="world-choices" aria-labelledby="game-pilihan">
      <h2 id="game-pilihan"><MapPin :size="20" aria-hidden="true" /> Game Pilihan</h2>
      <nav class="world-shortcuts" aria-label="Jalan pintas ke game">
        <RouterLink v-for="place in places" :key="place.slug" :to="gameRoute(place)" :class="'world-shortcut--' + place.color">
          <span class="world-shortcut-icon" aria-hidden="true">{{ place.symbol }}</span>
          <span>{{ place.game.title }}</span><ArrowRight :size="15" aria-hidden="true" />
        </RouterLink>
      </nav>
      <RouterLink class="world-catalog" to="/games"><Gamepad2 :size="18" aria-hidden="true" /> Semua game</RouterLink>
    </section>
    <div class="world-footer">
      <div><Footprints :size="15" aria-hidden="true" /> Tempat bermain dan belajar untuk usia 3–5 tahun.</div>
      <nav id="kategori" aria-label="Kategori game">
        <RouterLink v-for="{ game } in places" :key="game.category.slug" :to="{ path: '/games', query: { category: game.category.slug } }">{{ game.category.name }}</RouterLink>
      </nav>
      <RouterLink to="/privasi">Privasi</RouterLink>
    </div>
  </div>
</template>
