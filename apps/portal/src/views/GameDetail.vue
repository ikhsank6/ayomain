<script setup lang="ts">
import { useRoute } from 'vue-router'
import { ArrowLeft, Clock3, Gamepad2, Play, Smartphone, UsersRound } from 'lucide-vue-next'
import { findGame } from '../lib/games'
import { difficulties } from '../lib/strings'

const route = useRoute()
const game = findGame(String(route.params.slug))
</script>
<template>
  <section class="wrap interior">
    <RouterLink class="text-link back" to="/games"><ArrowLeft :size="18" /> Semua Game</RouterLink>
    <div v-if="game" class="detail-grid">
      <div class="detail-art mint"><img v-if="game.thumbnail_url" :src="game.thumbnail_url" alt="" /><Gamepad2 v-else :size="100" /></div>
      <div class="detail-copy">
        <span class="hero-eyebrow">{{ game.category.name }} · Gratis</span>
        <h1>{{ game.title }}</h1><p class="lead">{{ game.description }}</p>
        <div class="chips"><span><UsersRound :size="18" /> Usia {{ game.min_age }}–{{ game.max_age }} tahun</span><span><Clock3 :size="18" /> {{ game.estimated_minutes }} menit</span><span>{{ difficulties[game.difficulty] }}</span><span><Smartphone :size="18" /> {{ game.orientation === 'landscape' ? 'Layar mendatar disarankan' : game.orientation === 'portrait' ? 'Layar tegak disarankan' : 'Semua orientasi' }}</span></div>
        <h2>Yang dipelajari</h2><p>{{ game.learning_objectives }}</p>
        <h2>Cara bermain</h2><p>{{ game.how_to_play }}</p>
        <RouterLink class="btn primary" :to="'/main/' + game.slug"><Play :size="18" fill="currentColor" /> Mainkan</RouterLink>
      </div>
    </div>
    <div v-else class="state"><p>Game ini belum tersedia.</p></div>
  </section>
</template>
