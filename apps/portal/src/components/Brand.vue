<script setup lang="ts">
import { Gamepad2 } from 'lucide-vue-next'
</script>

<template>
  <RouterLink class="brand" to="/" aria-label="AyoMain, beranda">
    <span class="brand-mark"><Gamepad2 :size="24" :stroke-width="2.6" /></span>
    <span>Ayo<span>Main</span><b>!</b></span>
  </RouterLink>
</template>
