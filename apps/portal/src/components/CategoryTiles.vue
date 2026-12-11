<script setup lang="ts">
import { ArrowUpRight } from 'lucide-vue-next'
import type { Category } from '@platform/shared-types'
import { categoryArt } from '../lib/strings'
defineProps<{ categories: Category[] }>()
</script>
<template>
  <div class="category-grid">
    <RouterLink v-for="category in categories" :key="category.id" :class="['category-tile', categoryArt[category.slug]?.accent || 'mint']" :to="{ path:'/games', query:{category:category.slug} }">
      <span class="category-symbol" aria-hidden="true">{{ categoryArt[category.slug]?.icon || '🎮' }}</span>
      <strong>{{ category.name }}</strong><ArrowUpRight :size="16" />
    </RouterLink>
  </div>
</template>
