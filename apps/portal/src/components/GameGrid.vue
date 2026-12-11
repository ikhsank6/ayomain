<script setup lang="ts">
import { Gamepad2 } from 'lucide-vue-next'
import type { Game } from '@platform/shared-types'
import GameCard from './GameCard.vue'
defineProps<{ games: Game[] }>()
</script>
<template>
  <div v-if="!games.length" class="state"><Gamepad2 :size="34" /><h3>Belum ada game</h3><p>Coba kata kunci atau kategori lain.</p></div>
  <div v-else class="game-grid"><GameCard v-for="game in games" :key="game.slug" :game="game" /></div>
</template>
