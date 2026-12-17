<script setup lang="ts">
import { computed, ref } from 'vue'
import { MapPin } from 'lucide-vue-next'
import { orchardField } from '../lib/world/garden'
import { fences, lake } from '../lib/world/places'
import {
  fromMinimapPercent, isMoveable, minimapBeds, minimapBuildings, minimapLocations, minimapRoads,
  toMinimapPercent, tractorClearance, worldBounds, worldDepth, worldWidth, type AvatarPose, type WorldPoint,
} from '../lib/world/minimap'

const props = defineProps<{
  pose: AvatarPose
  tractorPosition: WorldPoint
  nearbyId?: string
  targetId?: string
  disabled?: boolean
}>()

const emit = defineEmits<{
  navigate: [point: WorldPoint, locationId?: string]
}>()

const surface = ref<HTMLDivElement>()
const viewBox = `${worldBounds.minX} ${worldBounds.minZ} ${worldWidth} ${worldDepth}`
const clearance = computed(() => props.pose.driving ? tractorClearance : 0)
const locations = computed(() => minimapLocations.filter(loc => !props.pose.driving || loc.id !== 'tractor').map(loc => {
  if (loc.id !== 'tractor') return loc
  const { x, z } = props.tractorPosition
  return { ...loc, target: props.tractorPosition, pos: toMinimapPercent(x, z) }
}))
const playerPos = computed(() => toMinimapPercent(props.pose.x, props.pose.z))
const activeLocation = computed(() => minimapLocations.find(loc => loc.id === props.nearbyId))
const targetLocation = computed(() => minimapLocations.find(loc => loc.id === props.targetId))
const destination = computed(() => props.pose.path?.at(-1))
const routePoints = computed(() => {
  if (!props.pose.path) return ''
  return [props.pose, ...props.pose.path].map(point => `${point.x},${point.z}`).join(' ')
})

function onCanvasClick(event: MouseEvent) {
  if (props.disabled || !surface.value) return
  const bounds = surface.value.getBoundingClientRect()
  if (!bounds.width || !bounds.height) return
  const point = fromMinimapPercent(
    (event.clientX - bounds.left) / bounds.width,
    (event.clientY - bounds.top) / bounds.height,
  )
  if (isMoveable(point.x, point.z, clearance.value)) emit('navigate', point)
}
</script>

<template>
  <nav class="world-minimap" aria-label="Peta lokasi">
    <div class="minimap-header">
      <MapPin :size="13" aria-hidden="true" />
      <span v-if="activeLocation">{{ activeLocation.name }}</span>
      <span v-else-if="targetLocation">Ke {{ targetLocation.name }}</span>
      <span v-else>Peta Lokasi</span>
    </div>

    <div ref="surface" class="minimap-surface" @click="onCanvasClick">
      <svg class="minimap-svg" :viewBox="viewBox" preserveAspectRatio="none" aria-hidden="true">
        <rect :x="worldBounds.minX" :y="worldBounds.minZ" :width="worldWidth" :height="worldDepth" fill="#7ec266" />
        <ellipse cx="3" cy="5" rx="23" ry="16.5" fill="#93cf70" />
        <rect :x="orchardField.x" :y="orchardField.z" :width="orchardField.width" :height="orchardField.depth" rx="0.6" fill="#7eaa56" />
        <ellipse :cx="lake.x" :cy="lake.z" :rx="lake.radiusX" :ry="lake.radiusZ" fill="#46a9bc" stroke="#b4dcca" stroke-width="0.35" />

        <path
          v-for="(road, index) in minimapRoads"
          :key="index"
          :d="road"
          fill="none"
          stroke="#f0cc88"
          stroke-width="1.35"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <line v-for="fence in fences" :key="`${fence.x},${fence.z}`" :x1="fence.x" :y1="fence.z" :x2="fence.endX" :y2="fence.endZ"
          stroke="#fbebba" stroke-width="0.32" stroke-linecap="round" />

        <rect
          v-for="building in minimapBuildings"
          :key="building.id"
          :x="building.x"
          :y="building.y"
          :width="building.width"
          :height="building.height"
          rx="0.55"
          class="minimap-building"
          :class="'minimap-building--' + building.color"
        />

        <g class="minimap-garden-beds">
          <rect
            v-for="(bed, index) in minimapBeds"
            :key="index"
            :x="bed.x"
            :y="bed.y"
            :width="bed.width"
            :height="bed.height"
            rx="0.35"
            fill="#9b673f"
            stroke="#c88b50"
            stroke-width="0.25"
          />
        </g>

        <polyline
          v-if="routePoints"
          :points="routePoints"
          fill="none"
          stroke="#fff7dc"
          stroke-width="0.45"
          stroke-dasharray="0.9 0.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <circle
          v-if="destination"
          :cx="destination.x"
          :cy="destination.z"
          r="0.72"
          fill="#fff0a3"
          stroke="#173d33"
          stroke-width="0.26"
        />
      </svg>

      <button
        v-for="loc in locations"
        :key="loc.id"
        type="button"
        class="minimap-pin"
        :class="['minimap-pin--' + loc.color, { 'minimap-pin--active': nearbyId === loc.id, 'minimap-pin--target': targetId === loc.id }]"
        :style="{ left: loc.pos.x + '%', top: loc.pos.y + '%' }"
        :disabled="disabled"
        :aria-label="loc.name"
        :title="'Jalan ke ' + loc.name"
        @click.stop="emit('navigate', loc.target, loc.id)"
      >
        <span class="minimap-pin-dot" aria-hidden="true">{{ loc.symbol }}</span>
        <span class="minimap-pin-label" :class="'minimap-pin-label--' + loc.labelSide" aria-hidden="true">{{ loc.name }}</span>
      </button>

      <span
        class="minimap-player"
        :style="{ left: playerPos.x + '%', top: playerPos.y + '%' }"
        aria-hidden="true"
      >
        <span class="minimap-player-heading" :style="{ transform: 'rotate(' + pose.heading + 'deg)' }"></span>
        <span class="minimap-player-dot"></span>
      </span>
    </div>
  </nav>
</template>

<style scoped>
.world-minimap {
  position: absolute;
  right: var(--hud-right);
  bottom: var(--hud-bottom);
  z-index: 3;
  display: grid;
  gap: 5px;
  width: clamp(216px, 22vw, 258px);
  padding: 6px;
  border: 1px solid var(--hud-edge);
  border-radius: 15px;
  background: var(--hud-dark);
  color: var(--hud-light);
  box-shadow: 0 4px 0 #12352fc0, inset 0 1px #e2f4ce3b;
  user-select: none;
}

.minimap-header {
  display: flex;
  align-items: center;
  gap: 5px;
  padding-inline: 3px;
  font-size: 0.72rem;
  font-weight: 850;
  line-height: 1.1;
  letter-spacing: 0.01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.minimap-surface {
  position: relative;
  width: 100%;
  aspect-ratio: 56 / 42;
  overflow: hidden;
  border: 1px solid #d4ecc159;
  border-radius: 10px;
  cursor: pointer;
}

.minimap-svg {
  display: block;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.minimap-building--orange { fill: #f28b52; opacity: 0.7; }
.minimap-building--green { fill: #da6851; opacity: 0.7; }
.minimap-building--purple { fill: #8273bc; opacity: 0.7; }
.minimap-building--teal { fill: #2c9c94; opacity: 0.72; }
.minimap-building--blue { fill: #4592d6; opacity: 0.72; }
.minimap-building--red { fill: #e5584f; opacity: 0.75; }
.minimap-building--pink { fill: #b95a82; opacity: 0.78; }

.minimap-pin {
  --pin-fill: #643e2b;
  --pin-accent: #ffc574;
  position: absolute;
  z-index: 2;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  background: transparent;
  transform: translate(-50%, -50%);
  cursor: pointer;
}

.minimap-pin--green { --pin-fill: #315937; --pin-accent: #bbe497; }
.minimap-pin--purple { --pin-fill: #4f436f; --pin-accent: #ddc2f1; }
.minimap-pin--teal { --pin-fill: #245c5d; --pin-accent: #9ae5dc; }
.minimap-pin--blue { --pin-fill: #274f78; --pin-accent: #9fd0ff; }
.minimap-pin--red { --pin-fill: #8d3028; --pin-accent: #ffb69e; }
.minimap-pin--pink { --pin-fill: #74415e; --pin-accent: #f3bcd6; }
.minimap-pin--garden { --pin-fill: #385f37; --pin-accent: #f7dc8c; }
.minimap-pin--tractor { --pin-fill: #744b2e; --pin-accent: #ffca78; }
.minimap-pin--lake { --pin-fill: #246079; --pin-accent: #a7e4ec; }

.minimap-pin-dot {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 1.5px solid var(--pin-accent);
  border-radius: 50%;
  background: var(--pin-fill);
  box-shadow: 0 2px 4px #12292380;
  font-size: 0.78rem;
  line-height: 1;
  transition: transform 0.14s ease;
}

.minimap-pin:hover .minimap-pin-dot,
.minimap-pin:focus-visible .minimap-pin-dot {
  transform: scale(1.16);
}

.minimap-pin--active .minimap-pin-dot {
  box-shadow: 0 0 0 2px #fff2ae, 0 2px 6px #122923a8;
}

.minimap-pin--target .minimap-pin-dot {
  box-shadow: 0 0 0 2px #ffffff, 0 2px 6px #122923a8;
}

.minimap-pin:focus-visible {
  outline: none;
}

.minimap-pin:focus-visible .minimap-pin-dot {
  outline: 2px solid #fff1ae;
  outline-offset: 2px;
}

.minimap-pin-label {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  padding: 1px 4px;
  border-radius: 4px;
  background: #143d34d9;
  color: #fff8e3;
  font-size: 0.56rem;
  font-weight: 800;
  line-height: 1.2;
  white-space: nowrap;
  pointer-events: none;
}

.minimap-pin-label--top {
  bottom: calc(100% + 1px);
}

.minimap-pin-label--bottom {
  top: calc(100% + 1px);
}

.minimap-player {
  position: absolute;
  z-index: 3;
  width: 16px;
  height: 16px;
  transform: translate(-50%, -50%);
  pointer-events: none;
}

.minimap-player-heading {
  position: absolute;
  inset: 0;
  transform-origin: center;
}

.minimap-player-heading::before {
  content: "";
  position: absolute;
  left: 50%;
  top: -3px;
  width: 0;
  height: 0;
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  border-bottom: 6px solid #fff0a3;
  transform: translateX(-50%);
  filter: drop-shadow(0 1px 1px #173d33);
}

.minimap-player-dot {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 10px;
  height: 10px;
  border: 2px solid #513b24;
  border-radius: 50%;
  background: #fff0a3;
  box-shadow: 0 1px 3px #122923a0;
  transform: translate(-50%, -50%);
}

@media (max-width: 650px), (pointer: coarse) {
  .world-minimap {
    top: calc(var(--hud-top) + 54px);
    left: var(--hud-left);
    right: auto;
    bottom: auto;
    width: clamp(142px, 37vw, 168px);
    padding: 5px;
    border-radius: 12px;
    gap: 3px;
  }

  .minimap-header {
    font-size: 0.66rem;
  }

  .minimap-pin {
    width: 24px;
    height: 24px;
  }

  .minimap-pin-dot {
    width: 20px;
    height: 20px;
    font-size: 0.7rem;
  }

  .minimap-pin-label {
    display: none;
  }
}

@media (pointer: coarse) and (max-height: 450px) {
  .world-minimap {
    width: 136px;
  }
}
</style>
