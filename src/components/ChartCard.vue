<script setup lang="ts">
// Diagramm in einer Karte, dazu dieselben Werte als Tabelle (für Screenreader und zum Nachlesen).
import { computed } from 'vue'
import { Bar, Line } from 'vue-chartjs'
import {
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js'
import { useTheme } from 'vuetify'

Chart.register(BarElement, CategoryScale, LinearScale, LineElement, PointElement, Tooltip)

const props = defineProps<{
  title: string
  type: 'bar' | 'line'
  // Farbname aus src/theme/palette.ts
  color: 'data-strain' | 'data-sleep' | 'primary'
  unit: string
  labels: string[]
  values: number[]
}>()

const theme = useTheme()
const hasData = computed(() => props.values.some((v) => v > 0))
const format = (value: number) => `${value.toLocaleString('de-DE')} ${props.unit}`.trim()

// Die Farben kommen aus dem aktiven Theme, ein Wechsel färbt das Diagramm um.
// Vuetify lässt mehrere Farbformate zu, unsere Palette besteht aus Hex-Texten.
const hex = (name: string) => String(theme.current.value.colors[name])

const data = computed(() => {
  return {
    labels: props.labels,
    datasets: [
      {
        data: props.values,
        backgroundColor: hex(props.color),
        borderColor: hex(props.color),
        pointRadius: props.values.map((_, i) => (i === props.values.length - 1 ? 6 : 3)),
      },
    ],
  }
})

const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const options = computed(() => {
  const axis = { grid: { color: hex('border') }, ticks: { color: hex('text-muted') } }
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: reducedMotion ? (false as const) : undefined,
    scales: { x: axis, y: { ...axis, beginAtZero: props.type === 'bar' } },
    plugins: {
      tooltip: {
        callbacks: { label: (item: { raw: unknown }) => format(Number(item.raw)) },
      },
    },
  }
})
</script>

<template>
  <v-card color="surface" class="pa-4">
    <h2 class="title">{{ title }}</h2>
    <p v-if="!hasData" class="empty">Noch keine Daten in diesem Zeitraum.</p>
    <template v-else>
      <div class="canvas" aria-hidden="true">
        <Bar v-if="type === 'bar'" :data="data" :options="options" />
        <Line v-else :data="data" :options="options" />
      </div>
      <details>
        <summary>Werte als Tabelle</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Zeitpunkt</th>
              <th scope="col">{{ title }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(label, i) in labels" :key="label">
              <td>{{ label }}</td>
              <td>{{ format(values[i]!) }}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </template>
  </v-card>
</template>

<style scoped>
.title {
  margin-top: 0;
  font-size: 1rem;
}

.empty {
  color: var(--text-muted);
}

.canvas {
  position: relative;
  height: 220px;
}

summary {
  min-height: var(--touch);
  display: flex;
  align-items: center;
  cursor: pointer;
  color: var(--text-muted);
}

table {
  width: 100%;
  font-variant-numeric: tabular-nums;
}

th,
td {
  padding: var(--space-1) 0;
  text-align: left;
}
</style>
