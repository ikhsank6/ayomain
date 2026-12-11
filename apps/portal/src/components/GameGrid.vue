<script setup lang="ts">
import { Gamepad2 } from 'lucide-vue-next'
import type { Game } from '@platform/shared-types'
import GameCard from './GameCard.vue'
defineProps<{ games: Game[]; layout?: 'lobby' }>()
</script>
<template>
  <div v-if="!games.length" class="state"><Gamepad2 :size="34" /><h3>Belum ada game</h3><p>{{ layout === 'lobby' ? 'Cek kembali saat ada game yang tersedia.' : 'Coba kata kunci atau kategori lain.' }}</p></div>
  <div v-else class="game-grid" :class="{ 'lobby-grid': layout === 'lobby' }"><GameCard v-for="game in games" :key="game.slug" :game="game" :layout="layout" /></div>
</template>
