<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { Droplets, Fish, Gamepad2, Keyboard, Map as MapIcon, Menu, Play, RotateCcw, Shield, Shovel, ShoppingBasket, Sprout, Tractor, UsersRound, X } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import WorldJoystick from '../components/WorldJoystick.vue'
import WorldMinimap from '../components/WorldMinimap.vue'
import { fishingSpot, isNearFishingSpot, places, tractorHome, type FishingPhase, type Place } from '../lib/world/places'
import { fishSpecies, fishTypes, type FishSpecies } from '../lib/world/fishing'
import { crops, cropTypes, gardenEntrance, isNearOrchard, orchardEntrance, orchardParking, plantStage, plotPlant, type Crop, type GardenAction, type GardenPlot, type GardenTool } from '../lib/world/garden'
import { canReachTractor, type AvatarPose, type WorldPoint } from '../lib/world/minimap'
import { useGarden } from '../lib/world/use-garden'
import type { Marker, WorldControls } from '../lib/world/scene'
import '../styles/landing.css'

const router = useRouter()
const mapHost = ref<HTMLDivElement>()
const menu = ref<HTMLDialogElement>()
const seedPicker = ref<HTMLDialogElement>()
const markers = shallowRef<Marker[]>([])
const avatarMarker = shallowRef<Marker>()
const avatarPose = shallowRef<AvatarPose>({ x: -0.55, z: 4.6, heading: 0 })
const gardenMarker = shallowRef<Marker>()
const orchardMarker = shallowRef<Marker>()
const lakeMarker = shallowRef<Marker>()
const tractorMarker = shallowRef<Marker>()
const tractorPosition = shallowRef<WorldPoint>(tractorHome)
const nearby = shallowRef<Place>()
const nearbyPlot = ref<GardenPlot>()
const targetLocationId = ref<string>()
const state = ref<'loading' | 'ready' | 'fallback'>('loading')
const mapOpen = ref(false)
const menuOpen = ref(false)
const seedPlot = ref<GardenPlot>()
const seedsOpen = ref(false)
const tool = ref<GardenTool>()
const selectedCrop = ref<Crop>()
const savingGarden = ref(false)
const activityNotice = ref('')
const fishingPhase = ref<FishingPhase>()
const fishCaught = ref<Partial<Record<FishSpecies, number>>>({})
const discoveredFish = computed(() => Object.keys(fishCaught.value).length)
const { garden, temporary, act } = useGarden(() =>
  state.value === 'ready' && !menuOpen.value && !seedsOpen.value,
)
const plant = computed(() => nearbyPlot.value === undefined ? undefined : plotPlant(garden.value, nearbyPlot.value))
const stage = computed(() => plantStage(plant.value))
const basketItems = computed(() => cropTypes.filter(crop => garden.value.basket[crop] > 0))
const driving = computed(() => avatarPose.value.driving === true)
const tractorNearby = computed(() => !driving.value && canReachTractor(avatarPose.value, tractorPosition.value))
const orchardNearby = computed(() => isNearOrchard(avatarPose.value.x, avatarPose.value.z))
const fishingNearby = computed(() => !mapOpen.value && !driving.value && isNearFishingSpot(avatarPose.value.x, avatarPose.value.z))
const nearbyLocationId = computed(() => nearby.value?.slug ?? (fishingNearby.value ? 'lake' : orchardNearby.value ? 'orchard'
  : tractorNearby.value ? 'tractor' : nearbyPlot.value !== undefined ? 'garden' : undefined))
const tools = [
  { id: 'hoe', label: 'Cangkul', choose: 'Pilih cangkul', icon: Shovel, hint: 'Ketuk rumput bergaris untuk membuka petak.' },
  { id: 'seed', label: 'Bibit', choose: 'Pilih bibit', icon: Sprout, hint: 'Ketuk tanah yang sudah dicangkul untuk menanam.' },
  { id: 'water', label: 'Siram', choose: 'Pilih penyiram', icon: Droplets, hint: 'Ketuk petak berisi bibit untuk menyiram.' },
  { id: 'harvest', label: 'Panen', choose: 'Pilih keranjang panen', icon: ShoppingBasket, hint: 'Ketuk tanaman yang sudah matang untuk memanen.' },
] as const
const toolbarVisible = computed(() => !mapOpen.value && !driving.value && (tool.value || orchardNearby.value || nearbyPlot.value !== undefined ||
  (avatarPose.value.x > 1 && avatarPose.value.x < 10.5 && avatarPose.value.z > 5 && avatarPose.value.z < 13)))
const toolHint = computed(() => tools.find(item => item.id === tool.value)?.hint)
const plotAction = computed(() => {
  const expected = { grass: 'hoe', empty: 'seed', seed: 'water', ripe: 'harvest', sprout: undefined, leafy: undefined } as const
  const action = expected[stage.value]
  return !tool.value || tool.value === action ? action : undefined
})
const actionLabels = { hoe: 'Cangkul tanah', seed: 'Tanam', water: 'Siram', harvest: 'Panen' }
const market = places.find(place => place.slug === 'counting-fruits')!
let world: WorldControls | undefined
let disposed = false
let noticeTimer: ReturnType<typeof setTimeout>
let biteTimer: ReturnType<typeof setTimeout>

watch(garden, value => world?.showGarden(value))
watch(avatarPose, (pose, previous) => {
  if (pose.x !== previous.x || pose.z !== previous.z || pose.driving) stopFishing()
})

function gameRoute(place: Place) {
  return { path: '/main/' + place.slug, state: { fromWorld: true } }
}

function enter(place: Place) {
  void router.push(gameRoute(place))
}

function fallback() {
  stopFishing()
  world?.dispose()
  world = undefined
  nearby.value = undefined
  nearbyPlot.value = undefined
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
      avatarPose: pose => {
        avatarPose.value = pose
        if (!pose.path) targetLocationId.value = undefined
      },
      gardenMarker: marker => { gardenMarker.value = marker },
      orchardMarker: marker => { orchardMarker.value = marker },
      lakeMarker: marker => { lakeMarker.value = marker },
      tractorMarker: (marker, point) => {
        tractorMarker.value = marker
        if (point.x !== tractorPosition.value.x || point.z !== tractorPosition.value.z) tractorPosition.value = point
      },
      nearbyPlot: index => { nearbyPlot.value = index },
      usePlot,
      fish,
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
  clearTimeout(biteTimer)
  world?.dispose()
  world = undefined
})

function toggleMap() {
  mapOpen.value = !mapOpen.value
  if (mapOpen.value) stopFishing()
  world?.overview(mapOpen.value)
}

function openMenu() {
  stopFishing()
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

function navigateTo(point: WorldPoint, locationId?: string) {
  stopFishing()
  if (mapOpen.value) toggleMap()
  if (locationId && locationId !== 'garden' && locationId !== 'orchard') equipTool()
  targetLocationId.value = locationId
  if (locationId === 'tractor') world?.visitTractor()
  else if (locationId === 'orchard' && driving.value) world?.walkTo(orchardParking.x, orchardParking.z)
  else world?.walkTo(point.x, point.z)
}

function visitGarden() {
  navigateTo(gardenEntrance, 'garden')
}

function visitTractor() {
  navigateTo(tractorPosition.value, 'tractor')
}

function visitMarket() {
  navigateTo({ x: market.entrance[0], z: market.entrance[1] }, market.slug)
}

function showNotice(notice: string) {
  activityNotice.value = notice
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => { activityNotice.value = '' }, 3_200)
}

function stopFishing() {
  if (fishingPhase.value !== undefined) {
    clearTimeout(biteTimer)
    fishingPhase.value = undefined
  }
  world?.showFishing()
}

function fish() {
  if (!fishingNearby.value || menuOpen.value || seedsOpen.value || fishingPhase.value === 'waiting') return
  if (fishingPhase.value === 'bite') {
    fishingPhase.value = undefined
    const species = world?.reelInFish()
    if (!species) return
    fishCaught.value[species] = (fishCaught.value[species] ?? 0) + 1
    showNotice(`Kamu menangkap ${fishSpecies[species].name}!`)
    return
  }
  equipTool()
  fishingPhase.value = 'waiting'
  world?.showFishing('waiting')
  biteTimer = setTimeout(() => {
    fishingPhase.value = 'bite'
    world?.showFishing('bite')
  }, 2_400)
}

async function changeGarden(action: GardenAction, notice = '') {
  if (savingGarden.value) return
  savingGarden.value = true
  try {
    const changed = await act(action)
    if (changed && !disposed) {
      if (action.type !== 'deliver') world?.playGardenEffect(action.type === 'plant' ? 'seed' : action.type, action.plot)
      if (notice) showNotice(notice)
    }
  } finally { savingGarden.value = false }
}

function equipTool(next?: GardenTool) {
  tool.value = next
  world?.selectGardenTool(next)
}

function openSeedPicker(plot?: GardenPlot) {
  stopFishing()
  seedPlot.value = plot
  seedsOpen.value = true
  seedPicker.value?.showModal()
  world?.pause(true)
}

function chooseTool(next: GardenTool) {
  if (next === 'seed') openSeedPicker()
  else equipTool(tool.value === next ? undefined : next)
}

function usePlot(plot = nearbyPlot.value) {
  if (plot === undefined || savingGarden.value || seedsOpen.value || mapOpen.value || driving.value) return
  const current = plotPlant(garden.value, plot)
  const phase = plantStage(current)
  if (phase === 'grass' && typeof plot === 'string' && tool.value === 'hoe') {
    void changeGarden({ type: 'hoe', plot }, 'Tanah siap ditanami. Pilih bibit!')
  } else if (phase === 'empty' && tool.value === 'seed' && selectedCrop.value) {
    void changeGarden({ type: 'plant', plot, crop: selectedCrop.value }, 'Bibit ditanam. Pilih penyiram!')
  } else if (phase === 'empty' && !tool.value) {
    openSeedPicker(plot)
  } else if (phase === 'seed' && (!tool.value || tool.value === 'water')) {
    void changeGarden({ type: 'water', plot }, 'Tanah sudah disiram. Lihat tunasnya!')
  } else if (phase === 'ripe' && current && (!tool.value || tool.value === 'harvest')) {
    void changeGarden({ type: 'harvest', plot }, crops[current.crop].name + ' masuk keranjang.')
  }
}

function pickSeed(crop: Crop) {
  const plot = seedPlot.value
  selectedCrop.value = crop
  seedPicker.value?.close()
  if (plot === undefined) equipTool('seed')
  else void changeGarden({ type: 'plant', plot, crop })
}

function closeSeedPicker() {
  seedPlot.value = undefined
  seedsOpen.value = false
  world?.pause(false)
  mapHost.value?.querySelector('canvas')?.focus({ preventScroll: true })
}

function reset() {
  if (mapOpen.value) toggleMap()
  equipTool()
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
    <button v-if="state === 'ready' && !driving && !tractorNearby && !isVisible(tractorMarker)" class="world-hud-button world-tractor-toggle"
      :class="{ 'world-tractor-toggle--beside-garden': !isVisible(gardenMarker) }" aria-label="Ke traktor" type="button" @click="visitTractor">
      <Tractor :size="22" aria-hidden="true" />
    </button>
    <button class="world-hud-button world-menu-toggle" type="button" aria-label="Buka menu game" aria-haspopup="dialog" @click="openMenu">
      <Menu :size="22" aria-hidden="true" />
    </button>

    <template v-if="state === 'ready'">
      <nav class="world-pins" aria-label="Tempat bermain di dunia">
        <RouterLink
          v-for="(place, index) in places" v-show="!driving && isVisible(markers[index])" :key="place.slug"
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
        <button v-if="orchardMarker && isVisible(orchardMarker)" class="world-pin world-pin--garden" aria-label="Ke kebun sawit" type="button"
          @click="navigateTo(orchardEntrance, 'orchard')"
          :style="{ left: 'clamp(76px, ' + orchardMarker.x + '%, calc(100% - 76px))', top: orchardMarker.y + '%' }">
          <span class="world-pin-icon" aria-hidden="true">🌴</span> Kebun Sawit
        </button>
        <button v-if="!driving && !tractorNearby && tractorMarker && isVisible(tractorMarker)" class="world-pin world-pin--tractor" aria-label="Ke traktor" type="button"
          @click="visitTractor" :style="{ left: 'clamp(56px, ' + tractorMarker.x + '%, calc(100% - 56px))', top: tractorMarker.y + '%' }">
          <span class="world-pin-icon" aria-hidden="true">🚜</span> Traktor
        </button>
        <button v-if="!fishingNearby && lakeMarker && isVisible(lakeMarker)" class="world-pin world-pin--lake" aria-label="Ke danau" type="button"
          @click="navigateTo(fishingSpot, 'lake')" :style="{ left: 'clamp(56px, ' + lakeMarker.x + '%, calc(100% - 56px))', top: lakeMarker.y + '%' }">
          <span class="world-pin-icon" aria-hidden="true">🎣</span> Danau
        </button>
      </nav>

      <span v-if="mapOpen && avatarMarker" class="world-avatar" :style="{ left: avatarMarker.x + '%', top: avatarMarker.y + '%' }" aria-hidden="true">Kamu</span>

      <WorldMinimap
        :pose="avatarPose"
        :tractor-position="tractorPosition"
        :nearby-id="nearbyLocationId"
        :target-id="targetLocationId"
        :disabled="menuOpen || seedsOpen"
        @navigate="navigateTo"
      />

      <div class="world-controls">
        <WorldJoystick class="world-touch-control" :area="mapHost" :disabled="menuOpen || seedsOpen" @steer="steer" />
        <p><Keyboard :size="18" aria-hidden="true" /> WASD atau panah</p>
      </div>

      <div v-if="toolbarVisible" class="world-farm-dock">
        <p v-if="toolHint" class="world-farm-hint">{{ toolHint }}</p>
        <div class="world-farm-tools" role="group" aria-label="Peralatan kebun">
          <button v-for="item in tools" :key="item.id" class="world-farm-tool" type="button"
            :aria-label="item.choose" :aria-pressed="item.id === tool" :aria-haspopup="item.id === 'seed' ? 'dialog' : undefined"
            @click="chooseTool(item.id)">
            <span v-if="item.id === 'seed' && tool === 'seed' && selectedCrop" class="world-farm-seed" aria-hidden="true">{{ crops[selectedCrop].icon }}</span>
            <component :is="item.icon" v-else :size="21" aria-hidden="true" />
            <span>{{ item.id === 'seed' && tool === 'seed' && selectedCrop ? crops[selectedCrop].name : item.label }}</span>
          </button>
        </div>
      </div>

      <div v-if="basketItems.length" class="world-harvest" aria-label="Keranjang panen">
        <span v-for="crop in basketItems" :key="crop">{{ crops[crop].icon }} {{ garden.basket[crop] }}</span>
        <button v-if="nearby !== market" type="button" @click="visitMarket">Bawa ke Lapak Buah</button>
      </div>
      <p v-if="activityNotice" class="world-activity-notice" role="status">{{ activityNotice }}</p>

      <div v-if="driving || tractorNearby || fishingNearby || nearby || (nearbyPlot !== undefined && !mapOpen)" class="world-actions" :class="{ 'world-actions--farming': toolbarVisible }">
        <details v-if="fishingNearby" class="world-fish-collection">
          <summary>Jenis ikan {{ discoveredFish }}/{{ fishTypes.length }}</summary>
          <ul aria-label="Koleksi ikan">
            <li v-for="species in fishTypes" :key="species">
              <span class="world-fish-color" :style="{ backgroundColor: fishSpecies[species].color }" aria-hidden="true"></span>
              {{ fishSpecies[species].name }}
              <strong>{{ fishCaught[species] ?? 0 }}</strong>
            </li>
          </ul>
        </details>
        <button v-if="fishingNearby" type="button" class="world-enter world-fishing-action" aria-keyshortcuts="F"
          :aria-disabled="fishingPhase === 'waiting'" @click="fish">
          <Fish :size="19" aria-hidden="true" />
          <span aria-live="polite">{{ fishingPhase === 'waiting' ? 'Menunggu ikan…' : fishingPhase === 'bite' ? 'Tarik pancing!' : 'Lempar pancing' }}</span>
          <kbd aria-hidden="true">F</kbd>
        </button>
        <button v-if="driving || tractorNearby" type="button" class="world-enter world-tractor-action" aria-keyshortcuts="E" @click="world?.toggleTractor()">
          <Tractor :size="21" aria-hidden="true" /> {{ driving ? 'Turun dari traktor' : 'Naik traktor' }} <kbd aria-hidden="true">E</kbd>
        </button>
        <button v-if="nearby?.slug === 'counting-fruits' && basketItems.length" type="button" class="world-enter world-garden-action" :disabled="savingGarden"
          @click="changeGarden({ type: 'deliver' }, 'Hasil panen dipajang di Lapak Buah!')">
          Taruh hasil panen
        </button>
        <RouterLink v-if="nearby" class="world-enter" :to="gameRoute(nearby)">
          <Play :size="18" fill="currentColor" aria-hidden="true" /> Masuk {{ nearby.name }} <kbd>Enter</kbd>
        </RouterLink>
        <div v-if="nearbyPlot !== undefined && !mapOpen" class="world-garden-prompt">
          <small v-if="temporary">Kebun tersimpan selama halaman terbuka.</small>
          <button v-if="plotAction" type="button" class="world-enter world-garden-action" :disabled="savingGarden"
            :aria-keyshortcuts="nearby ? undefined : 'Enter'" @click="usePlot()">
            <component :is="tools.find(item => item.id === plotAction)?.icon" :size="18" aria-hidden="true" />
            {{ actionLabels[plotAction] }} <kbd v-if="!nearby" aria-hidden="true">Enter</kbd>
          </button>
          <div v-else-if="plant && (stage === 'sprout' || stage === 'leafy')" class="world-garden-growing">{{ crops[plant.crop].icon }} {{ crops[plant.crop].name }} sedang tumbuh</div>
          <div v-else-if="plant && stage === 'ripe'" class="world-garden-growing">{{ crops[plant.crop].icon }} {{ crops[plant.crop].name }} siap dipanen</div>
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
        <button v-for="crop in cropTypes" :key="crop" type="button" :autofocus="crop === (selectedCrop ?? 'tomato')" :disabled="savingGarden" @click="pickSeed(crop)">
          <span aria-hidden="true">{{ crops[crop].icon }}</span>
          {{ crops[crop].name }}
        </button>
      </div>
    </dialog>
  </section>
</template>
