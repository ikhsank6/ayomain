<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { Droplets, Gamepad2, Keyboard, Map as MapIcon, Menu, Play, RotateCcw, Shield, Shovel, Sprout, UsersRound, X } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import WorldJoystick from '../components/WorldJoystick.vue'
import { places, type Place } from '../lib/world/places'
import { crops, gardenEntrance, plantStage, type Crop, type GardenAction } from '../lib/world/garden'
import { useGarden } from '../lib/world/use-garden'
import type { Marker, WorldControls } from '../lib/world/scene'
import '../styles/landing.css'

const router = useRouter()
const mapHost = ref<HTMLDivElement>()
const menu = ref<HTMLDialogElement>()
const seedPicker = ref<HTMLDialogElement>()
const markers = shallowRef<Marker[]>([])
const avatarMarker = shallowRef<Marker>()
const gardenMarker = shallowRef<Marker>()
const nearby = shallowRef<Place>()
const nearbyPlot = ref<number>()
const state = ref<'loading' | 'ready' | 'fallback'>('loading')
const mapOpen = ref(false)
const menuOpen = ref(false)
const seedPlot = ref<number>()
const savingGarden = ref(false)
const gardenNotice = ref('')
const { garden, temporary, act } = useGarden(() =>
  state.value === 'ready' && !menuOpen.value && seedPlot.value === undefined,
)
const plant = computed(() => garden.value.plots[nearbyPlot.value ?? -1] ?? null)
const stage = computed(() => plantStage(plant.value))
const basketCount = computed(() => garden.value.basket.tomato + garden.value.basket.carrot)
const cropChoices = Object.keys(crops) as Crop[]
const market = places.find(place => place.slug === 'counting-fruits')!
let world: WorldControls | undefined
let disposed = false
let noticeTimer: ReturnType<typeof setTimeout>

watch(garden, value => world?.showGarden(value))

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
      gardenMarker: marker => { gardenMarker.value = marker },
      nearbyPlot: index => { nearbyPlot.value = index },
      usePlot,
      nearby: place => { nearby.value = place },
      enter,
      unavailable: fallback,
    }, arrival)
    world.showGarden(garden.value)
    world.pause(menu.value?.open === true)
    state.value = 'ready'
  } catch {
    if (!disposed) fallback()
  }
})
onBeforeUnmount(() => {
  disposed = true
  clearTimeout(noticeTimer)
  world?.dispose()
  world = undefined
})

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

function visitGarden() {
  if (mapOpen.value) toggleMap()
  world?.walkTo(gardenEntrance.x, gardenEntrance.z)
}

function visitMarket() {
  if (mapOpen.value) toggleMap()
  world?.walkTo(market.entrance[0], market.entrance[1])
}

async function changeGarden(action: GardenAction, notice = '') {
  if (savingGarden.value) return
  savingGarden.value = true
  try {
    const changed = await act(action)
    if (changed && notice && !disposed) {
      gardenNotice.value = notice
      clearTimeout(noticeTimer)
      noticeTimer = setTimeout(() => { gardenNotice.value = '' }, 3_200)
    }
  } finally { savingGarden.value = false }
}

function usePlot() {
  const plot = nearbyPlot.value
  if (plot === undefined || savingGarden.value || seedPlot.value !== undefined) return
  if (stage.value === 'empty') {
    seedPlot.value = plot
    seedPicker.value?.showModal()
    world?.pause(true)
  } else if (stage.value === 'seed') {
    void changeGarden({ type: 'water', plot }, 'Tanah sudah disiram. Lihat tunasnya!')
  } else if (stage.value === 'ripe' && plant.value) {
    void changeGarden({ type: 'harvest', plot }, crops[plant.value.crop].name + ' masuk keranjang.')
  }
}

async function plantSeed(crop: Crop) {
  if (seedPlot.value === undefined) return
  await changeGarden({ type: 'plant', plot: seedPlot.value, crop })
  seedPicker.value?.close()
}

function closeSeedPicker() {
  seedPlot.value = undefined
  world?.pause(false)
  mapHost.value?.querySelector('canvas')?.focus({ preventScroll: true })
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
    <button v-if="state === 'ready' && !isVisible(gardenMarker)" class="world-hud-button world-garden-toggle" aria-label="Ke kebun" type="button" @click="visitGarden">
      <Sprout :size="21" aria-hidden="true" />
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
        <button v-if="gardenMarker && isVisible(gardenMarker)" class="world-pin world-pin--garden" aria-label="Ke kebun" type="button" @click="visitGarden"
          :style="{ left: 'clamp(56px, ' + gardenMarker.x + '%, calc(100% - 56px))', top: gardenMarker.y + '%' }">
          <span class="world-pin-icon" aria-hidden="true">🌱</span>
          Kebun
        </button>
      </nav>

      <span v-if="mapOpen && avatarMarker" class="world-avatar" :style="{ left: avatarMarker.x + '%', top: avatarMarker.y + '%' }" aria-hidden="true">Kamu</span>

      <div class="world-controls">
        <WorldJoystick class="world-touch-control" :disabled="menuOpen || seedPlot !== undefined" @steer="steer" />
        <p><Keyboard :size="18" aria-hidden="true" /> WASD atau panah</p>
      </div>

      <div v-if="basketCount" class="world-harvest" aria-label="Keranjang panen">
        <span v-if="garden.basket.tomato">🍅 {{ garden.basket.tomato }}</span>
        <span v-if="garden.basket.carrot">🥕 {{ garden.basket.carrot }}</span>
        <button v-if="nearby !== market" type="button" @click="visitMarket">Bawa ke Lapak Buah</button>
      </div>
      <p v-if="gardenNotice" class="world-garden-notice" role="status">{{ gardenNotice }}</p>

      <div v-if="nearby || nearbyPlot !== undefined" class="world-actions">
        <button v-if="nearby?.slug === 'counting-fruits' && basketCount" type="button" class="world-enter world-garden-action" :disabled="savingGarden"
          @click="changeGarden({ type: 'deliver' }, 'Hasil panen dipajang di Lapak Buah!')">
          Taruh hasil panen
        </button>
        <RouterLink v-if="nearby" class="world-enter" :to="gameRoute(nearby)">
          <Play :size="18" fill="currentColor" aria-hidden="true" /> Masuk {{ nearby.name }} <kbd>Enter</kbd>
        </RouterLink>
        <div v-if="nearbyPlot !== undefined" class="world-garden-prompt" :aria-label="'Petak ' + (nearbyPlot + 1)">
          <small v-if="temporary">Kebun tersimpan selama halaman terbuka.</small>
          <button v-if="stage === 'empty' || stage === 'seed' || stage === 'ripe'" type="button" class="world-enter world-garden-action" :disabled="savingGarden"
            :aria-keyshortcuts="nearby ? undefined : 'Enter'" @click="usePlot">
            <Sprout v-if="stage === 'empty'" :size="18" aria-hidden="true" />
            <Droplets v-else-if="stage === 'seed'" :size="18" aria-hidden="true" />
            <Shovel v-else :size="18" aria-hidden="true" />
            {{ stage === 'empty' ? 'Tanam' : stage === 'seed' ? 'Siram' : 'Panen' }} <kbd v-if="!nearby" aria-hidden="true">Enter</kbd>
          </button>
          <div v-else-if="plant" class="world-garden-growing">{{ crops[plant.crop].icon }} {{ crops[plant.crop].name }} sedang tumbuh</div>
        </div>
      </div>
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
    <dialog ref="seedPicker" class="world-menu" aria-labelledby="seed-picker-title" @close="closeSeedPicker">
      <div class="world-menu-header">
        <h2 id="seed-picker-title">Pilih benih</h2>
        <button type="button" class="world-hud-button" aria-label="Tutup pilihan benih" @click="seedPicker?.close()"><X :size="19" aria-hidden="true" /></button>
      </div>
      <div class="world-seeds">
        <button v-for="crop in cropChoices" :key="crop" type="button" :autofocus="crop === 'tomato'" :disabled="savingGarden" @click="plantSeed(crop)">
          <span aria-hidden="true">{{ crops[crop].icon }}</span>
          {{ crops[crop].name }}
        </button>
      </div>
    </dialog>
  </section>
</template>
