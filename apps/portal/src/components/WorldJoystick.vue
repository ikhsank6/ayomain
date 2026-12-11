<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{ disabled: boolean }>()
const emit = defineEmits<{ steer: [x: number, y: number] }>()
const base = ref<HTMLDivElement>()
const activePointer = ref<number | null>(null)
const offset = ref({ x: 0, y: 0 })

function steer(event: PointerEvent) {
  if (event.pointerId !== activePointer.value || !base.value) return
  const bounds = base.value.getBoundingClientRect()
  const x = event.clientX - (bounds.left + bounds.width / 2)
  const y = event.clientY - (bounds.top + bounds.height / 2)
  const distance = Math.hypot(x, y)
  const reach = bounds.width * 0.31
  const visualScale = Math.min(1, reach / (distance || 1))
  offset.value = { x: x * visualScale, y: y * visualScale }

  const deadZone = 0.14
  const strength = Math.max(0, (Math.min(1, distance / reach) - deadZone) / (1 - deadZone))
  emit('steer', x * strength / (distance || 1), y * strength / (distance || 1))
}

function start(event: PointerEvent) {
  if (props.disabled || event.button !== 0 || activePointer.value !== null || !base.value) return
  base.value.setPointerCapture(event.pointerId)
  activePointer.value = event.pointerId
  steer(event)
}

function reset() {
  const pointerId = activePointer.value
  if (pointerId === null) return
  activePointer.value = null
  offset.value = { x: 0, y: 0 }
  if (base.value?.hasPointerCapture(pointerId)) base.value.releasePointerCapture(pointerId)
  emit('steer', 0, 0)
}

function finish(event: PointerEvent) {
  if (event.pointerId === activePointer.value) reset()
}

function visibility() {
  if (document.hidden) reset()
}

watch(() => props.disabled, disabled => { if (disabled) reset() })
onMounted(() => {
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', visibility)
})
onBeforeUnmount(() => {
  window.removeEventListener('blur', reset)
  document.removeEventListener('visibilitychange', visibility)
  reset()
})
</script>

<template>
  <div
    ref="base" class="world-joystick" :class="{ 'world-joystick--active': activePointer !== null }"
    role="group" aria-label="Joystick arah"
    @pointerdown="start" @pointermove="steer" @pointerup="finish" @pointercancel="finish"
    @lostpointercapture="finish" @contextmenu.prevent
  >
    <span class="joystick-ticks" aria-hidden="true"></span>
    <span class="joystick-thumb" :style="{ translate: offset.x + 'px ' + offset.y + 'px' }" aria-hidden="true"></span>
  </div>
</template>

<style scoped>
.world-joystick {
  position: relative;
  width: var(--world-joystick-size);
  aspect-ratio: 1;
  overflow: hidden;
  border: 1px solid var(--hud-edge);
  border-radius: 50%;
  background: radial-gradient(circle, #2a594a 12%, #1a4036df 70%);
  box-shadow: 0 4px 0 #12352fac, inset 0 0 0 4px #e2f4ce1e;
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
}

.joystick-ticks {
  position: absolute;
  inset: 12%;
  border: 1px solid #a5c89e65;
  border-radius: 50%;
  background:
    linear-gradient(#d9e7b2c9, #d9e7b2c9) top center / 3px 7px no-repeat,
    linear-gradient(#d9e7b2c9, #d9e7b2c9) bottom center / 3px 7px no-repeat,
    linear-gradient(#d9e7b2c9, #d9e7b2c9) center left / 7px 3px no-repeat,
    linear-gradient(#d9e7b2c9, #d9e7b2c9) center right / 7px 3px no-repeat;
  pointer-events: none;
}

.joystick-thumb {
  position: absolute;
  inset: 31%;
  border: 1px solid #fff1bc;
  border-radius: 50%;
  background: radial-gradient(circle at 42% 35%, #fff1bb, #e9c47e 71%);
  box-shadow: 0 4px 0 #957645, 0 6px 13px #0e2c2c72, inset 0 0 0 4px #ffebaa90;
  transition: translate .14s ease-out;
  pointer-events: none;
}

.world-joystick--active .joystick-thumb { transition: none; }

@media (prefers-reduced-motion: reduce) {
  .joystick-thumb { transition: none; }
}
</style>
