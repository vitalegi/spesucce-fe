<script setup lang="ts">
import type { ChartData, ChartOptions } from 'chart.js'
import { Bar } from 'vue-chartjs'
import './chartSetup'

/** Grafico a barre (vue-chartjs): aggiorna il grafico esistente quando cambiano dati o opzioni. */
defineProps<{ data: ChartData<'bar'>; options: ChartOptions<'bar'> }>()
</script>

<template>
  <Bar :data="data" :options="options" />
</template>
