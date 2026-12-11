<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight, Play } from 'lucide-vue-next'
import CategoryTiles from '../components/CategoryTiles.vue'
import GameGrid from '../components/GameGrid.vue'
import { useCatalog } from '../lib/catalog'
import { recentGames } from '../lib/local-data'
import { useChildStore } from '../stores/child'
import { avatars } from '../lib/strings'

const child = useChildStore()
const { games, categories, load } = useCatalog()
load({ per_page: 6 })
const recent = computed(() => {
  if (!child.active) return []
  try { return recentGames(child.active.id) } catch { return [] }
})
</script>
<template>
  <div class="wrap interior">
    <section class="child-hero">
      <div><h1>Halo, {{ child.active?.display_name || 'teman' }}!</h1><p>Kamu mau bermain apa hari ini?</p>
        <RouterLink class="text-link" to="/profil">Pilih profil <ArrowRight :size="17" /></RouterLink>
      </div>
      <span aria-hidden="true">{{ child.active ? avatars[child.active.avatar]?.symbol : '🐰' }}</span>
    </section>
    <section v-if="child.active" id="terakhir" class="section">
      <h2>Terakhir Dimainkan</h2>
      <div v-if="recent.length" class="recent-list">
        <RouterLink v-for="{ game, total_play_count, highest_level } in recent" :key="game.slug" class="panel recent-item" :to="'/main/' + game.slug">
          <img v-if="game.thumbnail_url" :src="game.thumbnail_url" alt="" loading="lazy"><strong>{{ game.title }}<small>{{ total_play_count }} kali · {{ highest_level }} ronde</small></strong><Play :size="18" />
        </RouterLink>
      </div>
      <p v-else>Belum ada game yang selesai dimainkan.</p>
    </section>
    <section class="section"><div class="section-top"><h2>Ayo pilih game!</h2><RouterLink to="/games" class="text-link">Semua Game <ArrowRight :size="18" /></RouterLink></div>
      <GameGrid :games="games" />
    </section>
    <section id="kategori" class="section"><div class="section-top"><h2>Kategori</h2></div><CategoryTiles :categories="categories" /></section>
  </div>
</template>
<style scoped>
.recent-item small { display: block; font-weight: 400; }
</style>
