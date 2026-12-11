<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'
import { Search } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import GameGrid from '../components/GameGrid.vue'
import { useCatalog } from '../lib/catalog'
import { difficulties } from '../lib/strings'

const route = useRoute()
const router = useRouter()
const { games, categories, meta, load } = useCatalog()
const params = ['q', 'category', 'age', 'difficulty', 'sort', 'page'] as const
function value(key: typeof params[number]) { return typeof route.query[key] === 'string' ? route.query[key] as string : '' }
function reload() { return load(Object.fromEntries(params.map(key => [key, value(key)]))) }
let timer: ReturnType<typeof setTimeout>
function change(key: string, value: string) {
  const query = { ...route.query, ...(key !== 'page' ? { page: undefined } : {}), [key]: value || undefined }
  void router.replace({ query })
}
function search(event: Event) {
  const term = (event.target as HTMLInputElement).value
  clearTimeout(timer)
  timer = setTimeout(() => change('q', term.trim()), 260)
}
onBeforeUnmount(() => clearTimeout(timer))
watch(() => route.query, reload, { immediate: true })
</script>

<template>
  <section class="wrap interior">
    <div class="page-title"><h1>Semua Game</h1><p>Pilih permainan yang kamu suka dan mulai petualanganmu.</p></div>
    <div id="kategori" class="filters panel">
      <label class="search-field"><span>Cari game</span><span class="input-icon"><Search :size="19" /><input type="search" placeholder="Cari game…" :value="value('q')" @input="search"></span></label>
      <label>Kategori<select :value="value('category')" @change="change('category', ($event.target as HTMLSelectElement).value)"><option value="">Semua kategori</option><option v-for="category in categories" :key="category.id" :value="category.slug">{{ category.name }}</option></select></label>
      <label>Usia<select :value="value('age')" @change="change('age', ($event.target as HTMLSelectElement).value)"><option value="">Semua usia</option><option v-for="age in [3,4,5]" :key="age" :value="age">{{ age }} tahun</option></select></label>
      <label>Kesulitan<select :value="value('difficulty')" @change="change('difficulty', ($event.target as HTMLSelectElement).value)"><option value="">Semua tingkat</option><option v-for="(label, key) in difficulties" :key="key" :value="key">{{ label }}</option></select></label>
      <label>Urutkan<select :value="value('sort')" @change="change('sort', ($event.target as HTMLSelectElement).value)"><option value="">Terbaru</option><option value="popular">Sering dimainkan di browser ini</option></select></label>
    </div>
    <GameGrid :games="games" />
    <div v-if="meta && meta.last_page > 1" class="actions pagination">
      <button class="btn outline" :disabled="meta.page === 1" @click="change('page', String(meta.page - 1))">Sebelumnya</button>
      <span>{{ meta.page }} / {{ meta.last_page }}</span>
      <button class="btn outline" :disabled="meta.page === meta.last_page" @click="change('page', String(meta.page + 1))">Berikutnya</button>
    </div>
  </section>
</template>
