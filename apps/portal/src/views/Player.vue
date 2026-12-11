<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, DoorOpen, Pause, Play, RotateCcw, Smartphone, Star, Volume2, VolumeX } from 'lucide-vue-next'
import { isGameToPortal, PROTOCOL, type GameResult, type PortalToGame } from '@platform/shared-types'
import { findGame } from '../lib/games'
import { getProfiles, message, newLocalId, saveSession } from '../lib/local-data'
import ConfirmDialog from '../components/ConfirmDialog.vue'

const route = useRoute()
const router = useRouter()
const returnPath = window.history.state?.fromWorld === true ? '/' : '/beranda'
const game = findGame(String(route.params.slug))
const immersive = Boolean(game?.capabilities.includes('fullscreen'))
const market = game?.slug === 'counting-fruits'
const launch = ref('')
const frame = ref<HTMLIFrameElement>()
const ready = ref(false)
const active = ref(false)
const muted = ref(false)
const paused = ref(false)
const portrait = ref(matchMedia('(orientation: portrait)').matches)
const error = ref('')
const saveError = ref('')
const saving = ref(false)
const leaving = ref<'exit' | 'restart' | null>(null)
const completed = ref<GameResult>()
const saved = ref(false)
const profileId = ref<string | null>(null)
const orientationNotice = computed(() => game?.orientation === (portrait.value ? 'landscape' : 'portrait'))
let startedAt = 0
let endedAt = 0
let timer: ReturnType<typeof setTimeout>

function load() {
  clearTimeout(timer)
  completed.value = undefined
  ready.value = active.value = paused.value = saved.value = false
  startedAt = endedAt = 0
  saveError.value = error.value = ''
  if (!game) {
    fail('Game ini belum tersedia.')
    return
  }
  try { profileId.value = getProfiles().activeChildId } catch { profileId.value = null }
  launch.value = newLocalId()
  timer = setTimeout(() => { if (!ready.value) fail('Permainan terlalu lama dimuat. Coba lagi.') }, 15000)
}

function fail(text: string) {
  ready.value = false
  error.value = text
  clearTimeout(timer)
}

function post(payload: PortalToGame) {
  frame.value?.contentWindow?.postMessage(payload, location.origin)
}

function receive(event: MessageEvent) {
  if (!launch.value || !game || error.value || event.origin !== location.origin || event.source !== frame.value?.contentWindow || !isGameToPortal(event.data)) return
  const received = event.data
  if (received.type === 'sdk:ready') {
    if (ready.value || received.gameId !== game.slug || !/^1\./.test(received.sdkVersion)) return
    post({ protocol: PROTOCOL, type: 'portal:init' })
    post({ protocol: PROTOCOL, type: 'portal:mute', muted: muted.value })
    ready.value = true
    clearTimeout(timer)
  } else if (!ready.value) return
  else if (received.type === 'sdk:progress' && received.event === 'game_started' && !startedAt) {
    startedAt = Date.now()
    active.value = true
  } else if (received.type === 'sdk:completed' && active.value && received.summary.score <= game.max_score
    && received.summary.completedLevels <= game.levels) {
    endedAt = Date.now()
    completed.value = received.summary
    leaving.value = null
    active.value = false
    void persist()
  } else if (received.type === 'sdk:exit-request') askLeave('exit')
  else if (received.type === 'sdk:error') {
    active.value = false
    fail('Permainan mengalami gangguan. Coba mulai lagi.')
  }
}

async function persist() {
  if (!game || !profileId.value || !startedAt || saved.value || saving.value) return
  saving.value = true
  saveError.value = ''
  try {
    await saveSession({
      id: launch.value,
      childId: profileId.value,
      slug: game.slug,
      title: game.title,
      started_at: new Date(startedAt).toISOString(),
      duration_seconds: Math.floor(((endedAt || Date.now()) - startedAt) / 1000),
      result: completed.value ?? null,
    })
    saved.value = true
  } catch (issue) { saveError.value = message(issue) }
  finally { saving.value = false }
}

function togglePause() {
  paused.value = !paused.value
  post({ protocol: PROTOCOL, type: paused.value ? 'portal:pause' : 'portal:resume' })
}
function toggleMute() {
  muted.value = !muted.value
  post({ protocol: PROTOCOL, type: 'portal:mute', muted: muted.value })
}
function askLeave(action: 'exit' | 'restart') {
  if (leaving.value || saving.value) return
  if (active.value) {
    leaving.value = action
    post({ protocol: PROTOCOL, type: 'portal:pause', showOverlay: false })
  } else void leave(action)
}
function cancelLeave() {
  leaving.value = null
  if (active.value) post({ protocol: PROTOCOL, type: paused.value ? 'portal:pause' : 'portal:resume' })
}
async function leave(action: 'exit' | 'restart') {
  if (saving.value) return
  leaving.value = null
  if (active.value) {
    endedAt = Date.now()
    active.value = false
    await persist()
  }
  if (action === 'restart') load()
  else if (returnPath === '/') await router.push({ path: '/', state: { worldPlace: game?.slug ?? null } })
  else await router.push(returnPath)
}

const resize = () => { portrait.value = matchMedia('(orientation: portrait)').matches }
const unload = (event: BeforeUnloadEvent) => { if (active.value) event.preventDefault() }
onMounted(() => {
  window.addEventListener('message', receive)
  window.addEventListener('resize', resize)
  window.addEventListener('beforeunload', unload)
  load()
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  window.removeEventListener('message', receive)
  window.removeEventListener('resize', resize)
  window.removeEventListener('beforeunload', unload)
})
</script>

<template>
  <section class="player" :class="{ 'player--immersive': immersive }">
    <header class="player-bar">
      <button class="btn ghost" aria-label="Keluar" @click="askLeave('exit')"><ArrowLeft :size="21" /> <span v-if="!immersive">Keluar</span></button>
      <strong v-if="!immersive">{{ game?.title || 'AyoMain!' }}</strong>
      <div class="player-buttons">
        <button v-if="!immersive || active" class="icon-button" :aria-label="paused ? 'Lanjutkan' : 'Jeda'" :disabled="!ready || Boolean(completed)" @click="togglePause"><Play v-if="paused" /><Pause v-else /></button>
        <button class="icon-button" :aria-label="muted ? 'Nyalakan suara' : 'Bisukan suara'" :aria-pressed="muted" @click="toggleMute"><VolumeX v-if="muted" /><Volume2 v-else /></button>
        <button v-if="!immersive || active" class="icon-button" aria-label="Mulai ulang" :disabled="!launch" @click="askLeave('restart')"><RotateCcw /></button>
      </div>
    </header>
    <p v-if="orientationNotice && !completed && !error" class="player-notice"><Smartphone :size="19" /> Putar perangkat untuk pengalaman bermain yang lebih nyaman.</p>
    <div class="player-stage">
      <iframe v-if="game && launch && !error" ref="frame" :key="launch" :src="game.entry_url" :title="game?.title || 'Permainan'" :inert="Boolean(completed)" allow="autoplay; fullscreen" referrerpolicy="no-referrer"></iframe>
      <div v-if="!ready" class="player-overlay">
        <div v-if="error" class="state"><h2>Permainan belum bisa dibuka</h2><p role="alert">{{ error }}</p><button class="btn primary" @click="leave('restart')">Coba lagi</button></div>
        <div v-else class="state" role="status"><h2>Menyiapkan permainan…</h2><progress aria-label="Memuat permainan" /></div>
      </div>
      <div v-if="completed" class="player-overlay">
        <div class="result">
          <span v-if="immersive" class="result-stars" role="img" :aria-label="`${completed.stars} bintang`"><Star v-for="star in completed.stars" :key="star" aria-hidden="true" /></span>
          <span v-else class="result-stars" aria-hidden="true">{{ '⭐'.repeat(completed.stars) }}</span>
          <h1>Hebat, kamu berhasil!</h1><p v-if="saveError" role="alert">{{ saveError }}</p>
          <p v-else role="status">{{ saving ? 'Menyimpan hasil bermain…' : saved ? 'Hasil bermain sudah tersimpan.' : 'Permainan selesai.' }}</p>
          <button v-if="saveError" class="btn outline" @click="persist">Coba simpan lagi</button>
          <div class="actions"><button class="btn primary" :disabled="saving" @click="leave('restart')"><RotateCcw :size="18" /> Main lagi</button><button class="btn ghost" :disabled="saving" @click="leave('exit')">Pilih game lain</button></div>
        </div>
      </div>
    </div>
    <ConfirmDialog
      v-if="leaving"
      :game-style="immersive"
      :title="leaving === 'exit' ? (market ? 'Tutup lapak?' : 'Keluar dari permainan?') : (market ? 'Mulai dari awal?' : 'Mulai ulang permainan?')"
      :description="market ? 'Pesanan yang sedang dikerjakan akan berakhir.' : 'Ronde yang sedang dimainkan akan berakhir.'"
      :action="leaving === 'exit' ? 'Keluar' : 'Mulai ulang'"
      :cancel-label="immersive && !paused ? 'Lanjut main' : 'Batal'"
      @cancel="cancelLeave"
      @confirm="leave(leaving!)"
    >
      <template v-if="immersive" #symbol>
        <DoorOpen v-if="leaving === 'exit'" :size="34" />
        <RotateCcw v-else :size="34" />
      </template>
    </ConfirmDialog>
  </section>
</template>
