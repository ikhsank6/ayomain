<script setup lang="ts">
import { ArrowRight, BookOpen, Brain, Calculator, Leaf, Palette, Play, Puzzle, Shapes, UsersRound } from 'lucide-vue-next'
import GameGrid from '../components/GameGrid.vue'
import { useCatalog } from '../lib/catalog'
import orchard from '../../../../games/counting-fruits/src/assets/orchard-market.webp'
import '../styles/landing.css'

const { games, categories, load } = useCatalog()
const playableCategories = categories.filter(category => category.games_count)
load({ per_page: 3 })

const categoryIcons = new Map([
  ['matematika', Calculator],
  ['bahasa', BookOpen],
  ['lingkungan', Leaf],
  ['logika', Puzzle],
  ['memori', Brain],
  ['kreativitas', Palette],
])

</script>

<template>
  <div class="play-lobby">
    <section class="lobby-entrance" aria-labelledby="lobby-title">
      <img :src="orchard" alt="" width="1672" height="941" fetchpriority="high">
      <div class="wrap lobby-entrance-inner">
        <div class="lobby-intro">
          <h1 id="lobby-title">Hari ini main apa?</h1>
          <p>Game gratis untuk anak usia 3–5 tahun. Langsung main dari browser.</p>
          <RouterLink class="lobby-start" :to="{ path: '/', hash: '#game-pilihan' }">
            <Play :size="20" fill="currentColor" aria-hidden="true" /> Pilih game
          </RouterLink>
        </div>
      </div>
    </section>

    <div class="wrap lobby-grounds">
      <section class="lobby-shelf" aria-labelledby="game-pilihan">
        <div class="lobby-section-top">
          <h2 id="game-pilihan">Game Pilihan</h2>
          <RouterLink class="lobby-link" to="/games">Lihat semua game <ArrowRight :size="19" aria-hidden="true" /></RouterLink>
        </div>
        <GameGrid layout="lobby" :games="games" />
      </section>

      <section id="kategori" class="lobby-paths" aria-labelledby="lobby-categories">
        <h2 id="lobby-categories">Main per kategori</h2>
        <p v-if="!playableCategories.length">Belum ada kategori dengan game yang tersedia.</p>
        <ul v-else class="lobby-path-list">
          <li v-for="category in playableCategories" :key="category.id">
            <RouterLink :to="{ path: '/games', query: { category: category.slug } }">
              <component :is="categoryIcons.get(category.slug) ?? Shapes" :size="23" aria-hidden="true" />
              {{ category.name }}
            </RouterLink>
          </li>
        </ul>
      </section>

      <section class="lobby-profiles" aria-labelledby="lobby-profiles-title">
        <div>
          <h2 id="lobby-profiles-title">Simpan progres bermain</h2>
          <p>Pilih profil pemain untuk menyimpan progres di browser ini.</p>
        </div>
        <RouterLink class="lobby-profile-link" to="/profil">
          <UsersRound :size="18" aria-hidden="true" /> Pilih profil
        </RouterLink>
      </section>
    </div>
  </div>
</template>

