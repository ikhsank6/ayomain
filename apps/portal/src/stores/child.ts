import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Child } from '@platform/shared-types'
import { getProfiles, selectProfile } from '../lib/local-data'

export const useChildStore = defineStore('child', () => {
  const children = ref<Child[]>([])
  const activeChildId = ref<string | null>(null)
  const active = computed(() => children.value.find(child => child.id === activeChildId.value))

  function load() {
    const data = getProfiles()
    children.value = data.children
    activeChildId.value = data.activeChildId
  }

  async function select(id: string | null) {
    await selectProfile(id)
    load()
  }

  return { children, active, load, select }
})
