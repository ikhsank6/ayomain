<script setup lang="ts">
import { ArrowRight, Clock3, Gamepad2, Play } from 'lucide-vue-next'
import type { Game } from '@platform/shared-types'
import { categoryArt } from '../lib/strings'
defineProps<{ game: Game }>()
</script>

<template>
  <article :class="['game-card', categoryArt[game.category.slug]?.accent ?? 'mint']">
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
