<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
defineProps<{ title: string; description: string; action: string; cancelLabel?: string; gameStyle?: boolean }>()
const emit = defineEmits<{ confirm: []; cancel: [] }>()
const dialog = ref<HTMLDialogElement>()
const titleId = useId()
const descriptionId = useId()
onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <dialog ref="dialog" class="dialog" :class="{ 'dialog--game': gameStyle }" :aria-labelledby="titleId" :aria-describedby="descriptionId" @cancel.prevent="emit('cancel')">
    <div v-if="$slots.symbol" class="confirm-symbol" aria-hidden="true"><slot name="symbol" /></div>
    <h2 :id="titleId">{{ title }}</h2>
    <p :id="descriptionId">{{ description }}</p>
    <div class="actions">
      <button class="btn ghost" type="button" autofocus @click="emit('cancel')">{{ cancelLabel ?? 'Batal' }}</button>
      <button class="btn danger" type="button" @click="emit('confirm')">{{ action }}</button>
    </div>
  </dialog>
</template>
