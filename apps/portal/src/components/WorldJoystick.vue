<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{ disabled: boolean; area?: HTMLElement }>()
const emit = defineEmits<{ steer: [x: number, y: number] }>()
const base = ref<HTMLDivElement>()
const activePointer = ref<number | null>(null)
const origin = ref<{ x: number; y: number } | null>(null)
const offset = ref({ x: 0, y: 0 })
let pending: { id: number; x: number; y: number } | null = null
let reachPx = 36

function applySteer(clientX: number, clientY: number, cx: number, cy: number) {
  const x = clientX - cx
  const y = clientY - cy
  const distance = Math.hypot(x, y)
  const visualScale = Math.min(1, reachPx / (distance || 1))
  offset.value = { x: x * visualScale, y: y * visualScale }

  const deadZone = 0.14
  const strength = Math.max(0, (Math.min(1, distance / reachPx) - deadZone) / (1 - deadZone))
  emit('steer', x * strength / (distance || 1), y * strength / (distance || 1))
}

function steer(event: PointerEvent) {
  if (event.pointerId !== activePointer.value || !base.value) return
  if (origin.value) {
    applySteer(event.clientX, event.clientY, origin.value.x, origin.value.y)
    return
  }
  const bounds = base.value.getBoundingClientRect()
  reachPx = bounds.width * 0.31 || 36
  applySteer(event.clientX, event.clientY, bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)
}

function start(event: PointerEvent) {
  if (props.disabled || event.button !== 0 || activePointer.value !== null || !base.value) return
  pending = null
  origin.value = null
  base.value.setPointerCapture(event.pointerId)
  activePointer.value = event.pointerId
  steer(event)
}

function onAreaDown(event: PointerEvent) {
  if (props.disabled || event.pointerType !== 'touch' || activePointer.value !== null || pending) return
  pending = { id: event.pointerId, x: event.clientX, y: event.clientY }
}

function onWindowMove(event: PointerEvent) {
  if (pending && event.pointerId === pending.id) {
    if (props.disabled) { pending = null; return }
    const dist = Math.hypot(event.clientX - pending.x, event.clientY - pending.y)
    if (dist < 8) return
    reachPx = (base.value?.getBoundingClientRect().width || 116) * 0.31
    origin.value = { x: pending.x, y: pending.y }
    activePointer.value = pending.id
    pending = null
    applySteer(event.clientX, event.clientY, origin.value.x, origin.value.y)
    return
  }
  if (origin.value && event.pointerId === activePointer.value) {
    applySteer(event.clientX, event.clientY, origin.value.x, origin.value.y)
  }
}

function reset() {
  pending = null
  const pointerId = activePointer.value
  if (pointerId === null) return
  activePointer.value = null
  origin.value = null
  offset.value = { x: 0, y: 0 }
  if (base.value?.hasPointerCapture(pointerId)) base.value.releasePointerCapture(pointerId)
  emit('steer', 0, 0)
}

function finish(event: PointerEvent) {
  if (pending?.id === event.pointerId) pending = null
  if (event.pointerId === activePointer.value) reset()
}

function visibility() {
  if (document.hidden) reset()
}

watch(() => props.disabled, disabled => { if (disabled) reset() })
watch(() => props.area, (next, prev) => {
  prev?.removeEventListener('pointerdown', onAreaDown)
  next?.addEventListener('pointerdown', onAreaDown)
}, { immediate: true })

onMounted(() => {
  window.addEventListener('pointermove', onWindowMove)
  window.addEventListener('pointerup', finish)
  window.addEventListener('pointercancel', finish)
  window.addEventListener('blur', reset)
  document.addEventListener('visibilitychange', visibility)
})
onBeforeUnmount(() => {
  props.area?.removeEventListener('pointerdown', onAreaDown)
  window.removeEventListener('pointermove', onWindowMove)
  window.removeEventListener('pointerup', finish)
  window.removeEventListener('pointercancel', finish)
  window.removeEventListener('blur', reset)
  document.removeEventListener('visibilitychange', visibility)
  reset()
})
</script>

<template>
  <div
    ref="base"
    class="world-joystick"
    :class="{ 'world-joystick--active': activePointer !== null, 'world-joystick--floating': origin !== null }"
    :style="origin ? { left: origin.x + 'px', top: origin.y + 'px' } : undefined"
    role="group"
    aria-label="Joystick arah"
    @pointerdown="start"
    @pointermove="steer"
    @pointerup="finish"
    @pointercancel="finish"
    @lostpointercapture="finish"
    @contextmenu.prevent
  >
    <span class="joystick-ring" aria-hidden="true"></span>
    <span class="joystick-ticks" aria-hidden="true"></span>
    <span class="joystick-thumb" :style="{ translate: offset.x + 'px ' + offset.y + 'px' }" aria-hidden="true"></span>
  </div>
</template>

<style scoped>
.world-joystick {
  position: relative;
  width: var(--world-joystick-size);
  aspect-ratio: 1;
  overflow: visible;
  border: 1px solid var(--hud-edge);
  border-radius: 50%;
  background: radial-gradient(circle, #2a594a 12%, #1a4036cf 72%);
  box-shadow: 0 4px 0 #12352fac, inset 0 0 0 4px #e2f4ce1e;
  opacity: 0.72;
  touch-action: none;
  user-select: none;
  -webkit-touch-callout: none;
  transition: opacity 0.14s ease, transform 0.14s ease, box-shadow 0.14s ease;
}

.world-joystick--active {
  opacity: 1;
  border-color: #fff1ae;
  background: radial-gradient(circle, #2f6553 12%, #173d33eb 74%);
  box-shadow: 0 0 0 10px #fff4b836, 0 8px 20px #0d2b248c, inset 0 0 0 5px #fff1ae3d;
  transform: scale(1.04);
}

.world-joystick--floating {
  position: fixed;
  z-index: 5;
  transform: translate(-50%, -50%) scale(1.04);
  pointer-events: none;
}

.joystick-ring {
  position: absolute;
  inset: -4px;
  border-radius: 50%;
  border: 2px solid #fff1ae00;
  pointer-events: none;
  transition: border-color 0.14s ease, transform 0.14s ease;
}

.world-joystick--active .joystick-ring {
  border-color: #fff1ae88;
  transform: scale(1.08);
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
  transition: translate .14s ease-out, transform .1s ease-out;
  pointer-events: none;
}

.world-joystick--active .joystick-thumb {
  transition: none;
  transform: scale(0.92);
  box-shadow: 0 2px 0 #8a6b3b, 0 0 14px #fff2ae80, inset 0 0 0 5px #fff7d6aa;
}

@media (prefers-reduced-motion: reduce) {
  .world-joystick, .joystick-ring, .joystick-thumb { transition: none; }
}
</style>
