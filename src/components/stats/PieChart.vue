<script setup lang="ts">
import type { ChartData, ChartOptions } from 'chart.js'
import { Doughnut } from 'vue-chartjs'
import './chartSetup'

/** Grafico a ciambella (vue-chartjs): aggiorna il grafico esistente quando cambiano dati o opzioni. */
defineProps<{ data: ChartData<'doughnut'>; options: ChartOptions<'doughnut'> }>()
</script>

<template>
  <Doughnut :data="data" :options="options" />
</template>
