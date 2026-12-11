import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { getGarden, getProfiles, localDataKey, updateGarden } from '../local-data'
import { growGarden, hasGrowingPlants, newGarden, useGardenAction, type Garden, type GardenAction } from './garden'

export function useGarden(isActive: () => boolean) {
  const garden = shallowRef(newGarden())
  const temporary = ref(false)
  let profileId: string | null = null
  let previous = 0
  let timer: ReturnType<typeof setInterval>
  let queue = Promise.resolve()

  function sync() {
    if (temporary.value) return
    try { garden.value = getGarden(profileId) }
    catch { temporary.value = true }
  }

  function onStorage(event: StorageEvent) {
    if (event.key === localDataKey || event.key === null) sync()
  }

  function change(mutate: (garden: Garden) => boolean): Promise<boolean> {
    const pending = queue.then(async () => {
      if (!temporary.value) {
        try {
          const result = await updateGarden(profileId, mutate)
          garden.value = result.garden
          return result.changed
        } catch { temporary.value = true }
      }
      const next = structuredClone(garden.value)
      const changed = mutate(next)
      if (changed) garden.value = next
      return changed
    })
    queue = pending.then(() => undefined, () => undefined)
    return pending
  }

  function resetClock() {
    previous = Date.now()
  }

  function tick() {
    const end = Date.now()
    // Bound the interval so a suspended tab cannot advance the plants by its time away.
    const start = Math.max(previous, end - 1_500)
    previous = end
    if (!document.hidden && isActive() && hasGrowingPlants(garden.value)) {
      void change(current => growGarden(current, start, end))
    }
  }

  watch(isActive, resetClock)
  onMounted(() => {
    try { profileId = getProfiles().activeChildId }
    catch { temporary.value = true }
    sync()
    resetClock()
    timer = setInterval(tick, 1_000)
    document.addEventListener('visibilitychange', resetClock)
    window.addEventListener('storage', onStorage)
  })
  onBeforeUnmount(() => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', resetClock)
    window.removeEventListener('storage', onStorage)
  })

  return { garden, temporary, act: (action: GardenAction) => change(current => useGardenAction(current, action, Date.now())) }
}
