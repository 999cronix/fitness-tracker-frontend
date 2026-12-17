<script setup lang="ts">
// Halbkreis: diese Woche gegen den Schnitt der letzten vier Wochen. Skala 0 bis 150 %.
import { computed } from 'vue'

const props = defineProps<{ value: number; average: number; label: string }>()

const SCALE = 150
const percent = computed(() =>
  props.average > 0 ? Math.round((props.value / props.average) * 100) : null,
)
const share = computed(() => Math.min(100, ((percent.value ?? 0) / SCALE) * 100))
const text = computed(() => `${props.value.toLocaleString('de-DE')} kg`)
const comparison = computed(() =>
  percent.value === null ? 'Noch kein Vergleich' : `${percent.value} % deines 4-Wochen-Schnitts`,
)
</script>

<template>
  <div class="arc" role="img" :aria-label="`${label}: ${text}, ${comparison}`">
    <svg viewBox="0 0 240 130" aria-hidden="true">
      <path class="track" d="M 10 120 A 110 110 0 0 1 230 120" />
      <path
        class="fill"
        :class="{ empty: share === 0 }"
        d="M 10 120 A 110 110 0 0 1 230 120"
        pathLength="100"
        :stroke-dasharray="`${share} 100`"
      />
    </svg>
    <p class="number">{{ text }}</p>
    <p class="label">{{ label }}</p>
    <p class="label">{{ comparison }}</p>
  </div>
</template>

<style scoped>
.arc {
  width: min(240px, 100%);
  margin-inline: auto;
  text-align: center;
}

svg {
  display: block;
  width: 100%;
}

path {
  fill: none;
  stroke-width: 14;
}

.track {
  stroke: var(--border-strong);
}

.fill {
  stroke: rgb(var(--v-theme-data-strain));
  stroke-linecap: round;
}

.empty {
  stroke: transparent;
}

p {
  margin: 0;
}

.number {
  margin-top: calc(-1 * var(--space-5, 24px));
  font-size: 2rem;
  font-weight: 800;
}

.label {
  color: var(--text-muted);
  font-size: 0.875rem;
}
</style>
