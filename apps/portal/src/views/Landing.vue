<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { Gamepad2, Keyboard, Map as MapIcon, Menu, Play, RotateCcw, Shield, UsersRound, X } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import WorldJoystick from '../components/WorldJoystick.vue'
import { places, type Place } from '../lib/world/places'
import type { Marker, WorldControls } from '../lib/world/scene'
import '../styles/landing.css'

const router = useRouter()
const mapHost = ref<HTMLDivElement>()
const menu = ref<HTMLDialogElement>()
const markers = shallowRef<Marker[]>([])
const avatarMarker = shallowRef<Marker>()
const nearby = shallowRef<Place>()
const state = ref<'loading' | 'ready' | 'fallback'>('loading')
const mapOpen = ref(false)
const menuOpen = ref(false)
let world: WorldControls | undefined
let disposed = false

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
  mapOpen.value = false
  state.value = 'fallback'
}

onMounted(async () => {
  try {
    const { mountWorld } = await import('../lib/world/scene')
    if (disposed || !mapHost.value) return
    const arrival = places.find(place => place.slug === window.history.state?.worldPlace)
    world = mountWorld(mapHost.value, {
      layout: points => { markers.value = points },
      avatarMarker: marker => { avatarMarker.value = marker },
      nearby: place => { nearby.value = place },
      enter,
      unavailable: fallback,
    }, arrival)
    world.pause(menu.value?.open === true)
    state.value = 'ready'
  } catch {
    if (!disposed) fallback()
  }
})
onBeforeUnmount(() => { disposed = true; world?.dispose() })

function toggleMap() {
  mapOpen.value = !mapOpen.value
  world?.overview(mapOpen.value)
}

function openMenu() {
  menu.value?.showModal()
  menuOpen.value = true
  world?.pause(true)
}

function closeMenu() {
  menuOpen.value = false
  world?.pause(false)
}

function steer(x: number, y: number) {
  world?.steer(x, y)
}

function reset() {
  if (mapOpen.value) toggleMap()
  world?.reset()
  menu.value?.close()
}

function isVisible(point?: Marker) {
  return point && point.x > 2 && point.x < 98 && point.y > 12 && point.y < 83
}
</script>

<template>
  <section class="world-frame" :class="'world-frame--' + state" aria-labelledby="lobby-title">
    <h1 id="lobby-title" class="world-sr">Dunia AyoMain!</h1>
    <div ref="mapHost" class="world-map"></div>

    <button v-if="state === 'ready'" class="world-hud-button world-map-toggle" type="button"
      :aria-label="mapOpen ? 'Tutup peta dunia' : 'Buka peta dunia'" :aria-pressed="mapOpen" @click="toggleMap">
      <MapIcon :size="21" aria-hidden="true" />
    </button>
    <button class="world-hud-button world-menu-toggle" type="button" aria-label="Buka menu game" aria-haspopup="dialog" @click="openMenu">
      <Menu :size="22" aria-hidden="true" />
    </button>

    <template v-if="state === 'ready'">
      <nav class="world-pins" aria-label="Tempat bermain di dunia">
        <RouterLink
          v-for="(place, index) in places" v-show="isVisible(markers[index])" :key="place.slug"
          :to="gameRoute(place)" :aria-label="'Mainkan ' + place.game.title"
          class="world-pin" :class="['world-pin--' + place.color, { 'world-pin--near': nearby === place }]"
          :style="{ left: 'clamp(56px, ' + markers[index]?.x + '%, calc(100% - 56px))', top: markers[index]?.y + '%' }"
        >
          <span class="world-pin-icon" aria-hidden="true">{{ place.symbol }}</span>
          <span>{{ place.name }}</span>
        </RouterLink>
      </nav>

      <span v-if="mapOpen && avatarMarker" class="world-avatar" :style="{ left: avatarMarker.x + '%', top: avatarMarker.y + '%' }" aria-hidden="true">Kamu</span>

      <div class="world-controls">
        <WorldJoystick class="world-touch-control" :disabled="menuOpen" @steer="steer" />
        <p><Keyboard :size="18" aria-hidden="true" /> WASD atau panah</p>
      </div>

      <RouterLink v-if="nearby" class="world-enter" :to="gameRoute(nearby)">
        <Play :size="18" fill="currentColor" aria-hidden="true" /> Masuk {{ nearby.name }} <kbd>Enter</kbd>
      </RouterLink>
    </template>

    <p v-else-if="state === 'loading'" class="world-status" role="status">Menyiapkan dunia…</p>
    <nav v-else class="world-fallback" aria-label="Tempat bermain di dunia">
      <RouterLink v-for="place in places" :key="place.slug" :to="gameRoute(place)" :aria-label="'Mainkan ' + place.game.title">
        <img :src="place.game.thumbnail_url" alt="" width="620" height="620">
        <span>{{ place.name }} <Play :size="16" fill="currentColor" aria-hidden="true" /></span>
      </RouterLink>
    </nav>

    <dialog ref="menu" class="world-menu" aria-labelledby="world-menu-title" @close="closeMenu">
      <div class="world-menu-header">
        <h2 id="world-menu-title">Menu Game</h2>
        <button type="button" class="world-hud-button" aria-label="Tutup menu game" @click="menu?.close()" autofocus><X :size="19" aria-hidden="true" /></button>
      </div>
      <div class="world-menu-actions">
        <button v-if="state === 'ready'" type="button" @click="reset"><RotateCcw :size="18" aria-hidden="true" /> Kembali ke titik awal</button>
        <RouterLink to="/profil"><UsersRound :size="18" aria-hidden="true" /> Profil Pemain</RouterLink>
        <RouterLink to="/games"><Gamepad2 :size="18" aria-hidden="true" /> Semua game</RouterLink>
        <RouterLink to="/privasi"><Shield :size="18" aria-hidden="true" /> Privasi</RouterLink>
      </div>
    </dialog>
  </section>
</template>
