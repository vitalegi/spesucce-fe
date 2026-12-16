<script setup lang="ts">
import { computed } from 'vue'
import { dotClass } from './boardColors'
import type { BoardColor } from '@/types/api'

/** Pallino del colore personale della board; niente se la board non ha colore. */
const props = defineProps<{ color?: BoardColor | null }>()
const cls = computed(() => dotClass(props.color))
</script>

<template>
  <span
    v-if="cls"
    :class="['inline-block size-2.5 shrink-0 self-center rounded-full', cls]"
    aria-hidden="true"
    data-testid="board-color-dot"
  />
</template>
