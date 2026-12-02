<script setup lang="ts">
import type { ChartData, ChartOptions } from 'chart.js'
import { Line } from 'vue-chartjs'
import './chartSetup'

/** Grafico a linee (vue-chartjs): aggiorna il grafico esistente quando cambiano dati o opzioni. */
defineProps<{ data: ChartData<'line'>; options: ChartOptions<'line'> }>()
</script>

<template>
  <Line :data="data" :options="options" />
</template>
