<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { ArrowUpRight, Gamepad2, Grid2X2, House, UsersRound } from 'lucide-vue-next'
import { useRoute } from 'vue-router'
import Brand from './components/Brand.vue'
import { useChildStore } from './stores/child'
import { avatars, strings as s } from './lib/strings'

const route = useRoute()
const child = useChildStore()
const playLobby = computed(() => route.path === '/')
const childArea = computed(() => route.path === '/beranda' || Boolean(child.active))
onMounted(() => {
  try { child.load() } catch { /* Guests can play when storage is unavailable. */ }
})
</script>

<template>
  <a class="skip-link" href="#utama">Ke konten utama</a>
  <template v-if="!route.meta.fullscreen">
    <header class="site-header" :class="{ 'site-header--lobby': playLobby }">
      <div class="wrap header-inner">
        <Brand />
        <nav class="main-nav" aria-label="Navigasi utama">
          <RouterLink v-if="!playLobby" :to="childArea ? '/beranda' : '/'"><House :size="17" /> {{ s.home }}</RouterLink>
          <RouterLink to="/games"><Gamepad2 :size="18" /> {{ s.games }}</RouterLink>
          <a v-if="playLobby" href="#kategori"><Grid2X2 :size="17" /> {{ s.categories }}</a>
          <RouterLink v-else :to="{ path: childArea ? '/beranda' : '/', hash: '#kategori' }"><Grid2X2 :size="17" /> {{ s.categories }}</RouterLink>
          <RouterLink v-if="child.active" to="/beranda#terakhir">{{ s.recent }}</RouterLink>
        </nav>
        <RouterLink class="btn outline header-profile" to="/profil">
          <span v-if="child.active" aria-hidden="true">{{ avatars[child.active.avatar]?.symbol }}</span><UsersRound v-else :size="17" />
          <span>Profil Pemain</span>
        </RouterLink>
      </div>
    </header>
  </template>
  <main id="utama" :class="{ 'player-main': route.meta.fullscreen }"><RouterView :key="route.path" /></main>
  <footer v-if="!route.meta.fullscreen" class="site-footer" :class="{ 'site-footer--lobby': playLobby }">
    <div class="wrap footer-inner">
      <div><Brand /><p>Tempat bermain dan belajar untuk anak usia 3–5 tahun.</p></div>
      <div class="footer-links">
        <RouterLink to="/games">Semua Game</RouterLink>
        <RouterLink to="/privasi">Privasi <ArrowUpRight :size="15" /></RouterLink>
      </div>
    </div>
  </footer>
</template>
