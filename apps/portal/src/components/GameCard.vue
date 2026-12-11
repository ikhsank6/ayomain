<script setup lang="ts">
import { ArrowRight, Clock3, Gamepad2, Play } from 'lucide-vue-next'
import type { Game } from '@platform/shared-types'
import { categoryArt } from '../lib/strings'
defineProps<{ game: Game; layout?: 'lobby' }>()
</script>

<template>
  <article v-if="layout === 'lobby'" :class="['lobby-game', categoryArt[game.category.slug]?.accent ?? 'mint']">
    <RouterLink class="lobby-game-launch" :to="'/main/' + game.slug" :aria-label="'Mainkan ' + game.title">
      <div class="lobby-game-art">
        <img v-if="game.thumbnail_url" :src="game.thumbnail_url" alt="" loading="lazy" width="620" height="620">
        <Gamepad2 v-else :size="62" aria-hidden="true" />
      </div>
      <div class="lobby-game-caption">
        <div><span>{{ game.category.name }}</span><h3>{{ game.title }}</h3></div>
        <span class="lobby-game-play" aria-hidden="true"><Play :size="22" fill="currentColor" /></span>
      </div>
    </RouterLink>
    <RouterLink class="lobby-game-info" :to="'/games/' + game.slug" :aria-label="'Tentang ' + game.title">Tentang game</RouterLink>
  </article>
  <article v-else :class="['game-card', categoryArt[game.category.slug]?.accent ?? 'mint']">
    <RouterLink class="game-art" :to="'/games/' + game.slug" :aria-label="'Detail ' + game.title">
      <img v-if="game.thumbnail_url" :src="game.thumbnail_url" alt="" loading="lazy" width="620" height="620">
      <Gamepad2 v-else :size="72" />
      <span class="free-label">Gratis</span>
      <span class="image-arrow" aria-hidden="true"><ArrowRight :size="19" /></span>
    </RouterLink>
    <div class="card-body">
      <div class="card-meta"><span class="card-category">{{ game.category.name }}</span><span>Usia {{ game.min_age }}–{{ game.max_age }} tahun</span></div>
      <h3><RouterLink :to="'/games/' + game.slug">{{ game.title }}</RouterLink></h3>
      <p>{{ game.description }}</p>
      <div class="card-bottom">
        <span><Clock3 :size="15" /> {{ game.estimated_minutes }} menit</span>
        <RouterLink class="card-play" :to="'/main/' + game.slug" :aria-label="'Mainkan ' + game.title"><Play :size="15" fill="currentColor" /> Mainkan</RouterLink>
      </div>
    </div>
  </article>
</template>
